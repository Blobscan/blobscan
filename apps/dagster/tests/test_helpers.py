from datetime import UTC, datetime, timedelta
from unittest.mock import MagicMock

import pytest
from sqlalchemy import text
from sqlalchemy.sql.elements import TextClause

from analytics.defs import assets as assets_module
from analytics.defs.assets import hourly_metrics
from analytics.defs.helpers import (
    ADDRESS_ACTIVITY_COLUMNS,
    CHAIN_FORKS,
    GAS_PER_BLOB,
    METRICS_PARTITION_START,
    build_address_rollup_sql,
    build_aggregate_sql,
    build_chain_forks_sql,
    build_tx_hourly_sql,
    execute_full_refresh,
    execute_sql_window,
    execute_sqls_window,
    get_partition_start_date,
    partition_meta,
    start_of_week,
)
from tests.address_activity_setup import rows, run, seeded_address_activity


class TestBuildAggregateSql:
    def test_returns_text_clause(self):
        result = build_aggregate_sql("source", "target", "day")
        assert isinstance(result, TextClause)

    def test_replaces_source_table(self):
        result = build_aggregate_sql("hourly_metrics", "daily_metrics", "day")
        assert "hourly_metrics" in result.text
        assert "{{source_table}}" not in result.text

    def test_replaces_target_table(self):
        result = build_aggregate_sql("hourly_metrics", "daily_metrics", "day")
        assert "daily_metrics" in result.text
        assert "{{target_table}}" not in result.text

    def test_replaces_trunc(self):
        result = build_aggregate_sql("hourly_metrics", "daily_metrics", "week")
        assert "week" in result.text
        assert "{{trunc}}" not in result.text

    def test_no_remaining_placeholders(self):
        result = build_aggregate_sql("src", "tgt", "month")
        assert "{{" not in result.text
        assert "}}" not in result.text

    def test_rejects_unknown_trunc(self):
        with pytest.raises(ValueError, match="Invalid trunc"):
            build_aggregate_sql("src", "tgt", "hour; DROP TABLE x")


class TestBuildAddressRollupSql:
    def test_replaces_all_placeholders(self):
        result = build_address_rollup_sql(
            "address_daily_metrics", "address_monthly_metrics", "month",
        )
        assert "FROM address_daily_metrics" in result.text
        assert "INSERT INTO address_monthly_metrics" in result.text
        assert "DATE_TRUNC('month'" in result.text
        assert "{{" not in result.text
        assert "}}" not in result.text

    @pytest.mark.parametrize("trunc", ["hour", "day", "week; DROP TABLE x"])
    def test_rejects_a_trunc_that_is_not_a_rollup_level(self, trunc):
        with pytest.raises(ValueError, match="Invalid trunc"):
            build_address_rollup_sql("src", "tgt", trunc)


class TestPartitionMeta:
    def test_with_partition_key_range(self):
        context = MagicMock()
        context.partition_key_range.start = "2024-01-01-00:00"
        context.partition_key_range.end = "2024-01-02-00:00"
        assert partition_meta(context) == "2024-01-01-00:00..2024-01-02-00:00"

    def test_without_range_falls_back_to_partition_key(self):
        context = MagicMock()
        context.partition_key_range = None
        context.partition_key = "2024-01-01"
        assert partition_meta(context) == "2024-01-01"

    def test_without_range_or_key_returns_none(self):
        # spec=[] means no attributes exist, so getattr returns the defaults (None)
        context = MagicMock(spec=[])
        assert partition_meta(context) is None


class TestGetPartitionStartDate:
    def test_valid_datetime_format_env_var(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.setenv("DAGSTER_METRICS_START_DATE", "2024-03-13T13:55")
        monkeypatch.delenv("CHAIN_ID", raising=False)
        result = get_partition_start_date()
        assert result == datetime.strptime(
            "2024-03-13T13:55", "%Y-%m-%dT%H:%M").replace(
            tzinfo=UTC,
        )

    def test_valid_date_format_env_var(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.setenv("DAGSTER_METRICS_START_DATE", "2024-03-13")
        monkeypatch.delenv("CHAIN_ID", raising=False)
        result = get_partition_start_date()
        assert result == datetime.strptime("2024-03-13", "%Y-%m-%d").replace(
            tzinfo=UTC,
        )

    def test_invalid_env_var_raises_value_error(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.setenv("DAGSTER_METRICS_START_DATE", "not-a-date")
        with pytest.raises(
            ValueError,
            match="Invalid DAGSTER_METRICS_START_DATE format",
        ):
            get_partition_start_date()

    @pytest.mark.parametrize(
        ("chain_id", "expected"),
        [
            (1, datetime(2024, 3, 13, 13, 55, tzinfo=UTC)),
            (11155111, datetime(2024, 1, 30, 22, 51, tzinfo=UTC)),
            (560048, datetime(2025, 3, 17, 12, 0, tzinfo=UTC)),
            (100, datetime(2024, 3, 11, 18, 30, tzinfo=UTC)),
            (10200, datetime(2024, 1, 31, 18, 15, tzinfo=UTC)),
        ],
    )
    def test_known_chain_id_returns_metrics_partition_start(
        self,
        monkeypatch,
        chain_id,
        expected,
    ):
        monkeypatch.delenv("DAGSTER_METRICS_START_DATE", raising=False)
        monkeypatch.setenv("CHAIN_ID", str(chain_id))
        assert get_partition_start_date() == expected

    def test_unknown_chain_id_raises_value_error(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.delenv("DAGSTER_METRICS_START_DATE", raising=False)
        monkeypatch.setenv("CHAIN_ID", "9999")
        with pytest.raises(
            ValueError,
            match="Partition start date could not be determined",
        ):
            get_partition_start_date()

    @pytest.mark.parametrize("chain_id", ["", "  ", "mainnet"])
    def test_missing_or_invalid_chain_id_raises_value_error(
        self,
        monkeypatch: pytest.MonkeyPatch,
        chain_id: str,
    ):
        monkeypatch.delenv("DAGSTER_METRICS_START_DATE", raising=False)
        monkeypatch.setenv("CHAIN_ID", chain_id)
        with pytest.raises(ValueError, match="Invalid CHAIN_ID"):
            get_partition_start_date()

    def test_unset_chain_id_raises_value_error(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.delenv("DAGSTER_METRICS_START_DATE", raising=False)
        monkeypatch.delenv("CHAIN_ID", raising=False)
        with pytest.raises(ValueError, match="Invalid CHAIN_ID"):
            get_partition_start_date()

    def test_metrics_partition_start_covers_the_chains_of_chain_forks(self):
        assert set(METRICS_PARTITION_START) == set(CHAIN_FORKS)

    @pytest.mark.parametrize("chain_id", list(METRICS_PARTITION_START))
    def test_metrics_partition_start_is_not_after_the_first_fork(self, chain_id):
        partition_start = datetime.strptime(
            METRICS_PARTITION_START[chain_id], "%Y-%m-%dT%H:%M",
        ).replace(tzinfo=UTC)
        assert partition_start <= CHAIN_FORKS[chain_id].forks[0].activation_date


def make_postgres_mock(rowcount: int):
    mock_result = MagicMock()
    mock_result.rowcount = rowcount
    mock_conn = MagicMock()
    mock_conn.execute.return_value = mock_result
    mock_postgres = MagicMock()
    mock_postgres.transaction.return_value.__enter__.return_value = mock_conn
    mock_postgres.transaction.return_value.__exit__.return_value = False
    return mock_postgres, mock_conn


class TestExecuteSqlWindow:

    def _make_context(self, start, end):
        context = MagicMock()
        context.partition_time_window.start = start
        context.partition_time_window.end = end
        return context

    def test_returns_rowcount_and_elapsed_ms(self):
        start = datetime(2024, 1, 1, tzinfo=UTC)
        end = datetime(2024, 1, 1, 1, tzinfo=UTC)
        context = self._make_context(start, end)
        mock_postgres, _ = make_postgres_mock(rowcount=42)

        rowcount, ms = execute_sql_window(
            context=context,
            postgres=mock_postgres,
            sql=text("SELECT 1"),
            table="daily_metrics",
        )

        assert rowcount == 42
        assert isinstance(ms, int)
        assert ms >= 0

    def test_passes_partition_window_as_params(self):
        start = datetime(2024, 6, 1, 10, 0, tzinfo=UTC)
        end = datetime(2024, 6, 1, 11, 0, tzinfo=UTC)
        context = self._make_context(start, end)
        mock_postgres, mock_conn = make_postgres_mock(rowcount=0)
        sql = text("SELECT :from, :to")

        execute_sql_window(
            context=context, postgres=mock_postgres, sql=sql, table="daily_metrics",
        )

        mock_conn.execute.assert_called_with(sql, {"from": start, "to": end})

    def test_deletes_window_before_aggregating(self):
        start = datetime(2024, 6, 1, 10, 0, tzinfo=UTC)
        end = datetime(2024, 6, 1, 11, 0, tzinfo=UTC)
        context = self._make_context(start, end)
        mock_postgres, mock_conn = make_postgres_mock(rowcount=0)
        sql = text("SELECT :from, :to")

        execute_sql_window(
            context=context, postgres=mock_postgres, sql=sql, table="daily_metrics",
        )

        assert mock_conn.execute.call_count == 2
        delete_sql, delete_params = mock_conn.execute.call_args_list[0].args
        assert str(delete_sql) == (
            "DELETE FROM daily_metrics "
            "WHERE period_start >= :from AND period_start < :to"
        )
        assert delete_params == {"from": start, "to": end}

    def test_runs_in_a_transaction(self):
        context = self._make_context(
            datetime(2024, 1, 1, tzinfo=UTC),
            datetime(2024, 1, 1, 1, tzinfo=UTC),
        )
        mock_postgres, _ = make_postgres_mock(rowcount=5)

        execute_sql_window(
            context=context,
            postgres=mock_postgres,
            sql=text("SELECT 1"),
            table="daily_metrics",
        )

        mock_postgres.transaction.assert_called_once()
        mock_postgres.get_connection.assert_not_called()

    def test_runs_several_statements_in_one_transaction(self):
        start = datetime(2024, 6, 1, 10, 0, tzinfo=UTC)
        end = datetime(2024, 6, 1, 11, 0, tzinfo=UTC)
        context = self._make_context(start, end)
        mock_postgres, mock_conn = make_postgres_mock(rowcount=3)
        first, second = text("SELECT 1"), text("SELECT 2")

        results = execute_sqls_window(
            context=context,
            postgres=mock_postgres,
            sqls=[first, second],
            table="hourly_metrics",
        )

        assert [rowcount for rowcount, _ in results] == [3, 3]
        executed = [c.args[0] for c in mock_conn.execute.call_args_list]
        assert str(executed[0]).startswith("DELETE FROM hourly_metrics")
        assert executed[1:] == [first, second]
        mock_postgres.transaction.assert_called_once()


class TestExecuteFullRefresh:
    def test_deletes_table_then_runs_sql_in_one_transaction(self):
        mock_postgres, mock_conn = make_postgres_mock(rowcount=7)
        sql = text("SELECT 1")

        rowcount, ms = execute_full_refresh(
            postgres=mock_postgres, sql=sql, table="all_time_metrics",
        )

        assert rowcount == 7
        assert ms >= 0
        executed = [c.args[0] for c in mock_conn.execute.call_args_list]
        assert str(executed[0]) == "DELETE FROM all_time_metrics"
        assert executed[1:] == [sql]
        mock_postgres.transaction.assert_called_once()


class TestStartOfWeek:
    @pytest.mark.parametrize(
        ("dt", "expected"),
        [
            # Monday is the start of its own week
            (
                datetime(2024, 3, 11, 0, 0, tzinfo=UTC),
                datetime(2024, 3, 11, tzinfo=UTC),
            ),
            (
                datetime(2024, 3, 15, 14, 37, tzinfo=UTC),
                datetime(2024, 3, 11, tzinfo=UTC),
            ),
            # Sunday belongs to the week that started the previous Monday
            (
                datetime(2024, 3, 17, 23, 59, tzinfo=UTC),
                datetime(2024, 3, 11, tzinfo=UTC),
            ),
            # Crosses a year boundary
            (
                datetime(2025, 1, 1, 12, 0, tzinfo=UTC),
                datetime(2024, 12, 30, tzinfo=UTC),
            ),
        ],
    )
    def test_returns_monday_midnight(self, dt, expected):
        assert start_of_week(dt) == expected

    @pytest.mark.integration
    def test_matches_postgres_date_trunc_week(self, postgres):
        # Python and SQL must agree on what a week is.
        times = [
            datetime(2024, 2, 20, tzinfo=UTC) + timedelta(hours=7 * i)
            for i in range(120)
        ]
        with postgres.get_connection() as conn:
            for dt in times:
                db_week = conn.execute(
                    text("SELECT DATE_TRUNC('week', CAST(:dt AS timestamptz))"),
                    {"dt": dt},
                ).scalar_one()
                assert start_of_week(dt) == db_week, dt


class TestChainForks:
    @pytest.mark.parametrize("chain_id", list(CHAIN_FORKS))
    def test_forks_are_in_activation_order(self, chain_id):
        forks = CHAIN_FORKS[chain_id].forks
        assert [f.activation_slot for f in forks] == sorted(
            f.activation_slot for f in forks
        )

    def test_gives_one_row_for_each_fork(self, postgres):
        with postgres.get_connection() as conn:
            rows = conn.execute(text(build_chain_forks_sql(1))).mappings().all()

        forks = CHAIN_FORKS[1].forks
        assert len(rows) == len(forks)
        for row, fork in zip(rows, forks, strict=True):
            assert row["starts_at"] == fork.activation_date.replace(tzinfo=None)
            assert row["blob_gas_limit"] == fork.max_blobs_per_block * GAS_PER_BLOB
            assert row["blob_gas_target"] == (
                fork.target_blobs_per_block * GAS_PER_BLOB
            )
        assert [row["ends_at"] for row in rows[:-1]] == [
            row["starts_at"] for row in rows[1:]
        ]
        assert rows[-1]["ends_at"] is None

    @pytest.mark.parametrize("chain_id", [None, 9999])
    def test_gives_no_rows_for_an_unknown_chain(self, postgres, chain_id):
        with postgres.get_connection() as conn:
            rows = conn.execute(text(build_chain_forks_sql(chain_id))).all()

        assert rows == []

    @pytest.mark.parametrize("chain_id", [None, 1])
    def test_tx_hourly_sql_has_no_placeholder(self, chain_id):
        sql = build_tx_hourly_sql(chain_id).text
        assert "{{" not in sql
        assert "}}" not in sql


@pytest.mark.integration
class TestExecuteMetricsWindowKeepsOldAddressActivity:
    """An hour older than the retention keeps its address activity."""

    HOUR = "2025-02-05T16:00"

    @pytest.fixture(autouse=True)
    def _seed(self, postgres):
        with seeded_address_activity(postgres):
            yield

    def _hour_rows(self, postgres) -> dict[tuple, dict]:
        start = datetime(2025, 2, 5, 16)  # noqa: DTZ001
        return {
            (r["category"], r["rollup"]): {c: r[c] for c in ADDRESS_ACTIVITY_COLUMNS}
            for r in rows(postgres, "hourly_metrics")
            if r["period_start"] == start
        }

    def _use_current_cutoff(self, monkeypatch) -> None:
        """Use the real cutoff: the fixture hour is older than the retention."""
        monkeypatch.setattr(
            assets_module,
            "address_activity_cutoff",
            lambda: datetime.now(UTC).replace(minute=0, second=0, microsecond=0),
        )

    def test_rerun_keeps_the_activity(self, postgres, monkeypatch):
        before = self._hour_rows(postgres)
        assert before[(None, None)]["total_active_senders"]
        self._use_current_cutoff(monkeypatch)
        run(postgres, hourly_metrics, self.HOUR)
        assert self._hour_rows(postgres) == before

    def test_first_run_after_the_retention_has_no_activity(
        self, postgres, monkeypatch,
    ):
        with postgres.get_connection() as conn:
            conn.execute(text("DELETE FROM hourly_metrics"))
            conn.commit()
        self._use_current_cutoff(monkeypatch)
        run(postgres, hourly_metrics, self.HOUR)
        hour_rows = self._hour_rows(postgres)
        assert hour_rows
        for values in hour_rows.values():
            assert all(value is None for value in values.values())

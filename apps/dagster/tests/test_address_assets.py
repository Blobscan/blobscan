"""Integration tests for the address metrics Dagster assets.

The assets run against the containerized database with the standard fixture
data. The expected rows are calculated in Python from the fixtures.

Run with: pytest -m integration
"""

from collections import defaultdict
from datetime import UTC, datetime, timedelta

import dagster as dg
import pytest
from sqlalchemy import text

from analytics.defs import assets as assets_module
from analytics.defs.assets import (
    address_all_time_metrics,
    address_daily_metrics,
    address_hourly_metrics,
    address_monthly_metrics,
    address_weekly_metrics,
    address_yearly_metrics,
)
from analytics.defs.jobs import delete_old_address_hourly_metrics
from analytics.defs.resources.postgres import PostgresResource
from tests.test_assets import (
    _FIXTURES,
    _assert_usd_equal,
    _set_tx_forked,
    _sum_if_complete,
    _sum_usd,
    _sum_usd_if_complete,
    get_enriched_txs,
)

HOURLY_PARTITION_KEY = "2025-02-05T16:00"
HOURLY_PERIOD_START = datetime(2025, 2, 5, 16, tzinfo=UTC)

# 2025-02-05 has the self-send (0x06 -> 0x06) and the transaction from the
# receiver 0x02 to the sender 0x01, so 0x01 and 0x02 have both roles.
DAILY_PARTITION_KEY = "2025-02-05"
DAILY_PERIOD_START = datetime(2025, 2, 5, tzinfo=UTC)

# The fixture days are 2024-01-01, 2024-12-31, 2025-01-10, 2025-01-31,
# 2025-02-01 and 2025-02-05. The week of 2025-01-27 has days in two months.
WEEKLY_PARTITION_KEY = "2025-01-27"
WEEKLY_PERIOD_START = datetime(2025, 1, 27, tzinfo=UTC)
MONTHLY_PARTITION_KEY = "2025-02"
MONTHLY_PERIOD_START = datetime(2025, 2, 1, tzinfo=UTC)
YEARLY_PARTITION_KEY = "2025"
YEARLY_PERIOD_START = datetime(2025, 1, 1, tzinfo=UTC)
FIXTURE_MONTHS = ("2024-01", "2024-12", "2025-01", "2025-02")
FIXTURE_YEARS = ("2024", "2025")

SELF_SENDER = "0x0600000000000000000000000000000000000000"
BOTH_ROLES = "0x0200000000000000000000000000000000000000"
RECEIVER_ONLY = "0x0700000000000000000000000000000000000000"

ADDRESS_TABLES = (
    "address_hourly_metrics",
    "address_daily_metrics",
    "address_weekly_metrics",
    "address_monthly_metrics",
    "address_yearly_metrics",
    "address_all_time_metrics",
)

ROLES = ("sent", "received")

EXECUTION_FEE_COLUMNS = (
    "total_execution_base_fee",
    "total_priority_fee",
    "total_execution_base_fee_usd",
    "total_priority_fee_usd",
)


# ---------------------------------------------------------------------------
# Expected values
# ---------------------------------------------------------------------------


def _tx_blobs() -> dict[str, tuple[int, int]]:
    """Return (blob count, usage size) for each transaction hash."""
    usage = {b["versionedHash"]: b["usageSize"] for b in _FIXTURES["blobs"]}
    result: dict[str, tuple[int, int]] = defaultdict(lambda: (0, 0))
    for bot in _FIXTURES["blobsOnTxs"]:
        count, size = result[bot["txHash"]]
        result[bot["txHash"]] = (count + 1, size + usage[bot["blobHash"]])
    return result


def expected_rows(
    start: datetime | None = None, end: datetime | None = None,
) -> dict[str, dict]:
    """Return the expected metrics of each address in [start, end)."""
    blobs = _tx_blobs()
    rows: dict[str, dict] = {}

    for tx in get_enriched_txs(start, end):
        count, usage = blobs[tx["hash"]]
        for role, address in (("sent", tx["fromId"]), ("received", tx["toId"])):
            row = rows.setdefault(
                address, {"self": 0, "self_blobs": 0, "sent": [], "received": []},
            )
            row[role].append({**tx, "blobs": count, "usage": usage})
        if tx["fromId"] == tx["toId"]:
            rows[tx["fromId"]]["self"] += 1
            rows[tx["fromId"]]["self_blobs"] += count

    return rows


def _assert_row(actual: dict, expected: dict) -> None:
    for role in ROLES:
        txs = expected[role]
        prefix = f"{role}_"
        assert actual[prefix + "total_transactions"] == len(txs)
        assert actual[prefix + "total_blobs"] == sum(t["blobs"] for t in txs)
        assert actual[prefix + "total_blob_usage_size"] == sum(t["usage"] for t in txs)
        assert actual[prefix + "total_blob_base_fee"] == sum(
            t["blob_base_fee"] for t in txs
        )
        assert actual[prefix + "total_blob_as_calldata_fee"] == sum(
            t["blob_as_calldata_fee"] for t in txs
        )
        _assert_usd_equal(
            actual[prefix + "total_blob_base_fee_usd"],
            _sum_usd([t["blob_base_fee_usd"] for t in txs]),
        )
        _assert_usd_equal(
            actual[prefix + "total_blob_as_calldata_fee_usd"],
            _sum_usd([t["blob_as_calldata_fee_usd"] for t in txs]),
        )
        # The execution fees are None when one transaction of the role has no
        # execution fee data. A role with no transactions has 0.
        for fee in ("execution_base_fee", "priority_fee"):
            fees = [t[fee] for t in txs]
            assert actual[f"{prefix}total_{fee}"] == _sum_if_complete(fees), (
                role, fee,
            )
            _assert_usd_equal(
                actual[f"{prefix}total_{fee}_usd"],
                _sum_usd_if_complete(fees, [t[f"{fee}_usd"] for t in txs]),
            )
        assert actual[prefix + "total_usd_priced_transactions"] == sum(
            1 for t in txs if t["blob_base_fee_usd"] is not None
        )
        times = [t["blockDatetime"] for t in txs]
        first, last = (min(times), max(times)) if times else (None, None)
        assert actual[prefix + "first_block_timestamp"] == first
        assert actual[prefix + "last_block_timestamp"] == last

    assert actual["self_total_transactions"] == expected["self"]
    assert actual["self_total_blobs"] == expected["self_blobs"]
    non_self = [
        t["blockDatetime"] for t in expected["received"] if t["fromId"] != t["toId"]
    ]
    assert actual["received_first_non_self_block_timestamp"] == (
        min(non_self) if non_self else None
    )


# ---------------------------------------------------------------------------
# Helpers / fixtures
# ---------------------------------------------------------------------------


def _query(
    postgres: PostgresResource, table: str, **where: object,
) -> dict[str, dict]:
    clause = " AND ".join(f"{k} = :{k}" for k in where) or "TRUE"
    with postgres.get_connection() as conn:
        rows = conn.execute(
            text(f"SELECT * FROM {table} WHERE {clause}"),  # noqa: S608
            where,
        ).mappings().fetchall()
    return {row["address"]: dict(row) for row in rows}


def _run(postgres: PostgresResource, asset: dg.AssetsDefinition, key: str):
    return asset(context=dg.build_asset_context(partition_key=key), postgres=postgres)


def _fixture_days() -> list[str]:
    return sorted({
        datetime.fromisoformat(b["timestamp"]).strftime("%Y-%m-%d")
        for b in _FIXTURES["blocks"]
    })


def _run_daily_and_rollups(postgres: PostgresResource) -> None:
    """Run the daily, monthly and yearly levels for all the fixture days."""
    for day in _fixture_days():
        _run(postgres, address_daily_metrics, day)
    for month in FIXTURE_MONTHS:
        _run(postgres, address_monthly_metrics, month)
    for year in FIXTURE_YEARS:
        _run(postgres, address_yearly_metrics, year)


def _delete_address_tables(postgres: PostgresResource) -> None:
    with postgres.get_connection() as conn:
        for table in ADDRESS_TABLES:
            conn.execute(text(f"DELETE FROM {table}"))  # noqa: S608
        conn.commit()


@pytest.fixture(scope="class")
def clean_address_metrics(postgres):
    _delete_address_tables(postgres)
    yield
    _delete_address_tables(postgres)


@pytest.fixture(scope="class")
def no_hourly_retention():
    """Keep every hour, so the 2025 fixture hours are not skipped."""
    with pytest.MonkeyPatch.context() as mp:
        mp.setattr(
            assets_module,
            "address_hourly_retention_cutoff",
            lambda: datetime(2000, 1, 1, tzinfo=UTC),
        )
        yield


# ---------------------------------------------------------------------------
# Metrics tests
# ---------------------------------------------------------------------------


class _PeriodRowsMixin:
    """Check every row of one period against the fixture data."""

    def _rows(self, postgres) -> dict[str, dict]:
        raise NotImplementedError

    def _expected(self) -> dict[str, dict]:
        raise NotImplementedError

    def test_one_row_for_each_address(self, postgres):
        assert set(self._rows(postgres)) == set(self._expected())

    def test_metrics(self, postgres):
        rows = self._rows(postgres)
        for address, expected in self._expected().items():
            _assert_row(rows[address], expected)


class _AddressMetricsMixin(_PeriodRowsMixin):
    """Also check the roles. The period must include 2025-02-05."""

    def test_self_send_counts_in_both_roles(self, postgres):
        row = self._rows(postgres)[SELF_SENDER]
        assert row["self_total_transactions"] >= 1
        assert row["sent_total_transactions"] >= row["self_total_transactions"]
        assert row["received_total_transactions"] >= row["self_total_transactions"]
        assert row["self_total_blobs"] >= 1
        assert row["sent_total_blobs"] >= row["self_total_blobs"]
        assert row["received_total_blobs"] >= row["self_total_blobs"]

    def test_self_send_is_not_a_first_non_self_receive(self, postgres):
        # 0x06 receives only its own transactions.
        row = self._rows(postgres)[SELF_SENDER]
        assert row["received_first_block_timestamp"] is not None
        assert row["received_first_non_self_block_timestamp"] is None

    def test_address_with_both_roles(self, postgres):
        row = self._rows(postgres)[BOTH_ROLES]
        assert row["sent_total_transactions"] > 0
        assert row["received_total_transactions"] > 0

    def test_receiver_only_has_no_sent_values(self, postgres):
        row = self._rows(postgres)[RECEIVER_ONLY]
        assert row["sent_total_transactions"] == 0
        assert row["sent_total_blob_base_fee"] == 0
        assert row["sent_total_blob_base_fee_usd"] is None
        # A role with no transactions has no missing execution fee data.
        assert row["sent_total_execution_base_fee"] == 0
        assert row["sent_total_priority_fee"] == 0
        assert row["sent_total_execution_base_fee_usd"] is None
        assert row["sent_total_priority_fee_usd"] is None
        assert row["sent_first_block_timestamp"] is None
        assert row["received_total_transactions"] > 0


@pytest.mark.integration
class TestAddressHourlyMetrics(_AddressMetricsMixin):
    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_address_metrics, no_hourly_retention):  # noqa: ARG002
        _run(postgres, address_hourly_metrics, HOURLY_PARTITION_KEY)

    def _rows(self, postgres):
        return _query(
            postgres, "address_hourly_metrics", period_start=HOURLY_PERIOD_START,
        )

    def _expected(self):
        end = HOURLY_PERIOD_START + timedelta(hours=1)
        return expected_rows(HOURLY_PERIOD_START, end)

    def test_no_rows_for_other_periods(self, postgres):
        with postgres.get_connection() as conn:
            periods = conn.execute(
                text("SELECT DISTINCT period_start FROM address_hourly_metrics"),
            ).scalars().all()
        assert periods == [HOURLY_PERIOD_START.replace(tzinfo=None)]


@pytest.mark.integration
class TestAddressDailyMetrics(_AddressMetricsMixin):
    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_address_metrics):  # noqa: ARG002
        _run(postgres, address_daily_metrics, DAILY_PARTITION_KEY)

    def _rows(self, postgres):
        return _query(
            postgres, "address_daily_metrics", period_start=DAILY_PERIOD_START.date(),
        )

    def _expected(self):
        end = DAILY_PERIOD_START + timedelta(days=1)
        return expected_rows(DAILY_PERIOD_START, end)

    def test_daily_does_not_need_hourly_rows(self, postgres):
        assert _query(postgres, "address_hourly_metrics") == {}
        assert self._rows(postgres)


@pytest.mark.integration
class TestAddressWeeklyMetrics(_PeriodRowsMixin):
    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_address_metrics):  # noqa: ARG002
        for day in _fixture_days():
            _run(postgres, address_daily_metrics, day)
        _run(postgres, address_weekly_metrics, WEEKLY_PARTITION_KEY)

    def _rows(self, postgres):
        return _query(
            postgres, "address_weekly_metrics", period_start=WEEKLY_PERIOD_START.date(),
        )

    def _expected(self):
        end = WEEKLY_PERIOD_START + timedelta(days=7)
        return expected_rows(WEEKLY_PERIOD_START, end)

    def test_week_has_days_of_two_months(self):
        days = {
            tx["blockDatetime"].date()
            for tx in get_enriched_txs(
                WEEKLY_PERIOD_START, WEEKLY_PERIOD_START + timedelta(days=7),
            )
        }
        assert {day.month for day in days} == {1, 2}

    def test_no_rows_for_other_weeks(self, postgres):
        with postgres.get_connection() as conn:
            periods = conn.execute(
                text("SELECT DISTINCT period_start FROM address_weekly_metrics"),
            ).scalars().all()
        assert periods == [WEEKLY_PERIOD_START.date()]


@pytest.mark.integration
class TestAddressMonthlyMetrics(_AddressMetricsMixin):
    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_address_metrics):  # noqa: ARG002
        for day in _fixture_days():
            _run(postgres, address_daily_metrics, day)
        _run(postgres, address_monthly_metrics, MONTHLY_PARTITION_KEY)

    def _rows(self, postgres):
        return _query(
            postgres,
            "address_monthly_metrics",
            period_start=MONTHLY_PERIOD_START.date(),
        )

    def _expected(self):
        return expected_rows(MONTHLY_PERIOD_START, datetime(2025, 3, 1, tzinfo=UTC))


@pytest.mark.integration
class TestAddressYearlyMetrics(_AddressMetricsMixin):
    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_address_metrics):  # noqa: ARG002
        _run_daily_and_rollups(postgres)

    def _rows(self, postgres):
        return _query(
            postgres, "address_yearly_metrics", period_start=YEARLY_PERIOD_START.date(),
        )

    def _expected(self):
        return expected_rows(YEARLY_PERIOD_START, datetime(2026, 1, 1, tzinfo=UTC))

    def test_one_row_for_each_address_and_year(self, postgres):
        with postgres.get_connection() as conn:
            counts = conn.execute(
                text(
                    "SELECT period_start, COUNT(*) FROM address_yearly_metrics "
                    "GROUP BY period_start",
                ),
            ).all()
        expected = {
            datetime(int(year), 1, 1, tzinfo=UTC).date(): len(
                expected_rows(
                    datetime(int(year), 1, 1, tzinfo=UTC),
                    datetime(int(year) + 1, 1, 1, tzinfo=UTC),
                ),
            )
            for year in FIXTURE_YEARS
        }
        assert dict(counts) == expected


@pytest.mark.integration
class TestAddressAllTimeMetrics(_AddressMetricsMixin):
    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_address_metrics):  # noqa: ARG002
        _run_daily_and_rollups(postgres)
        address_all_time_metrics(postgres=postgres)

    def _rows(self, postgres):
        return _query(postgres, "address_all_time_metrics")

    def _expected(self):
        return expected_rows()

    def test_aggregated_until_is_the_last_closed_day(self, postgres):
        today = datetime.now(UTC).date()
        for row in self._rows(postgres).values():
            assert row["aggregated_until"] == today - timedelta(days=1)

    def test_current_day_is_not_included(self, postgres):
        today = datetime.now(UTC).date()
        with postgres.get_connection() as conn:
            conn.execute(
                text(
                    "INSERT INTO address_daily_metrics "
                    "(address, period_start, sent_total_transactions) "
                    "VALUES (:a, :d, 5)",
                ),
                {"a": RECEIVER_ONLY, "d": today},
            )
            conn.commit()
        try:
            address_all_time_metrics(postgres=postgres)
            row = self._rows(postgres)[RECEIVER_ONLY]
            assert row["sent_total_transactions"] == 0
        finally:
            with postgres.get_connection() as conn:
                conn.execute(
                    text("DELETE FROM address_daily_metrics WHERE period_start = :d"),
                    {"d": today},
                )
                conn.commit()
            address_all_time_metrics(postgres=postgres)


@pytest.mark.integration
class TestAddressAllTimeSources:
    """The fixture years are closed, so the all-time rows come from the years."""

    @pytest.fixture(autouse=True)
    def setup_metrics(self, postgres, clean_address_metrics):  # noqa: ARG002
        _delete_address_tables(postgres)
        _run_daily_and_rollups(postgres)

    def test_closed_years_come_from_the_yearly_rows(self, postgres):
        with postgres.get_connection() as conn:
            conn.execute(text("DELETE FROM address_daily_metrics"))
            conn.execute(text("DELETE FROM address_monthly_metrics"))
            conn.commit()
        address_all_time_metrics(postgres=postgres)

        rows = _query(postgres, "address_all_time_metrics")
        expected = expected_rows()
        assert set(rows) == set(expected)
        for address, row in expected.items():
            _assert_row(rows[address], row)

    def test_daily_rows_of_closed_years_are_not_counted_again(self, postgres):
        with postgres.get_connection() as conn:
            conn.execute(text("DELETE FROM address_yearly_metrics"))
            conn.commit()
        address_all_time_metrics(postgres=postgres)

        assert _query(postgres, "address_all_time_metrics") == {}


# ---------------------------------------------------------------------------
# Execution fee NULL rule
# ---------------------------------------------------------------------------

# 0x02 sends one transaction on 2025-02-05 and receives some transactions.
# All of them have execution fee data.
_FEE_DAY_TXS = get_enriched_txs(
    DAILY_PERIOD_START, DAILY_PERIOD_START + timedelta(days=1),
)
_FEE_SENT_TXS = [tx for tx in _FEE_DAY_TXS if tx["fromId"] == BOTH_ROLES]
_FEE_RECEIVED_TXS = [tx for tx in _FEE_DAY_TXS if tx["toId"] == BOTH_ROLES]
# The fixtures have no execution fee data for the transaction that 0x04 sends
# to 0x02 on 2025-01-10. It is the only transaction of that day.
_INCOMPLETE_SENDER = "0x0400000000000000000000000000000000000000"
_INCOMPLETE_MONTH = datetime(2025, 1, 1, tzinfo=UTC).date()


def _set_tx_gas_used(postgres: PostgresResource, tx: dict, gas_used: int | None):
    with postgres.get_connection() as conn:
        conn.execute(
            text("UPDATE transaction SET gas_used = :gas_used WHERE hash = :hash"),
            {"gas_used": gas_used, "hash": tx["hash"]},
        )
        conn.commit()


def _assert_execution_fees_are_null(row: dict, role: str) -> None:
    for column in EXECUTION_FEE_COLUMNS:
        assert row[f"{role}_{column}"] is None, column


@pytest.mark.integration
class TestAddressExecutionFeesOfIncompleteRows:
    """The execution fees of a role are NULL when one transaction has no data."""

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_address_metrics):  # noqa: ARG002
        _run(postgres, address_daily_metrics, DAILY_PARTITION_KEY)
        self.__class__.complete = _query(postgres, "address_daily_metrics")
        # Remove the execution fee data of one transaction that 0x02 receives.
        tx = _FEE_RECEIVED_TXS[0]
        _set_tx_gas_used(postgres, tx, None)
        try:
            _run(postgres, address_daily_metrics, DAILY_PARTITION_KEY)
            self.__class__.incomplete = _query(postgres, "address_daily_metrics")
        finally:
            _set_tx_gas_used(postgres, tx, tx["gasUsed"])

    def test_fixture_txs_have_execution_fee_data(self):
        assert _FEE_SENT_TXS
        assert len(_FEE_RECEIVED_TXS) > 1
        for tx in _FEE_SENT_TXS + _FEE_RECEIVED_TXS:
            assert tx["execution_base_fee"] is not None

    @pytest.mark.parametrize(
        ("role", "txs"), [("sent", _FEE_SENT_TXS), ("received", _FEE_RECEIVED_TXS)],
    )
    def test_complete_data_gives_the_sums(self, role, txs):
        row = self.complete[BOTH_ROLES]
        assert row[f"{role}_total_execution_base_fee"] == sum(
            tx["execution_base_fee"] for tx in txs
        )
        assert row[f"{role}_total_priority_fee"] == sum(
            tx["priority_fee"] for tx in txs
        )

    def test_role_with_incomplete_tx_is_null(self):
        _assert_execution_fees_are_null(self.incomplete[BOTH_ROLES], "received")

    def test_other_role_is_not_changed(self):
        before = self.complete[BOTH_ROLES]
        after = self.incomplete[BOTH_ROLES]
        assert after["sent_total_execution_base_fee"] is not None
        for column in EXECUTION_FEE_COLUMNS:
            assert after[f"sent_{column}"] == before[f"sent_{column}"], column

    def test_other_columns_of_the_role_are_not_null(self):
        before = self.complete[BOTH_ROLES]
        after = self.incomplete[BOTH_ROLES]
        for column in ("total_transactions", "total_blob_base_fee"):
            assert after[f"received_{column}"] == before[f"received_{column}"]


@pytest.mark.integration
class TestAddressExecutionFeesOfIncompleteRollups:
    """A level is NULL when one or more of its source rows are NULL."""

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_address_metrics):  # noqa: ARG002
        _run_daily_and_rollups(postgres)
        address_all_time_metrics(postgres=postgres)

    def test_month_with_null_day_is_null(self, postgres):
        rows = _query(
            postgres, "address_monthly_metrics", period_start=_INCOMPLETE_MONTH,
        )
        _assert_execution_fees_are_null(rows[_INCOMPLETE_SENDER], "sent")
        _assert_execution_fees_are_null(rows[BOTH_ROLES], "received")

    def test_role_with_no_transactions_is_zero(self, postgres):
        rows = _query(
            postgres, "address_monthly_metrics", period_start=_INCOMPLETE_MONTH,
        )
        row = rows[_INCOMPLETE_SENDER]
        assert row["received_total_transactions"] == 0
        assert row["received_total_execution_base_fee"] == 0
        assert row["received_total_priority_fee"] == 0

    def test_year_with_null_month_is_null_for_that_role_only(self, postgres):
        rows = _query(
            postgres, "address_yearly_metrics", period_start=YEARLY_PERIOD_START.date(),
        )
        row = rows[BOTH_ROLES]
        _assert_execution_fees_are_null(row, "received")
        # 0x02 sends only the transaction of 2025-02-05.
        assert row["sent_total_execution_base_fee"] == sum(
            tx["execution_base_fee"] for tx in _FEE_SENT_TXS
        )
        assert row["sent_total_priority_fee"] == sum(
            tx["priority_fee"] for tx in _FEE_SENT_TXS
        )

    def test_all_time_with_null_year_is_null_for_that_role_only(self, postgres):
        row = _query(postgres, "address_all_time_metrics")[BOTH_ROLES]
        _assert_execution_fees_are_null(row, "received")
        assert row["sent_total_execution_base_fee"] == sum(
            tx["execution_base_fee"] for tx in _FEE_SENT_TXS
        )

    def test_all_time_with_complete_years_is_not_null(self, postgres):
        row = _query(postgres, "address_all_time_metrics")[RECEIVER_ONLY]
        assert row["received_total_execution_base_fee"] > 0
        assert row["received_total_priority_fee"] > 0


# ---------------------------------------------------------------------------
# Reorg
# ---------------------------------------------------------------------------

# The only transaction that 0x02 sends.
_DAILY_TXS = get_enriched_txs(
    DAILY_PERIOD_START, DAILY_PERIOD_START + timedelta(days=1),
)
_REORGED_TX = next(tx for tx in _DAILY_TXS if tx["fromId"] == BOTH_ROLES)


@pytest.mark.integration
class TestAddressReorg:
    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_address_metrics):  # noqa: ARG002
        _run(postgres, address_daily_metrics, DAILY_PARTITION_KEY)
        self.__class__.before = _query(postgres, "address_daily_metrics")
        _set_tx_forked(postgres, _REORGED_TX, forked=True)
        try:
            _run(postgres, address_daily_metrics, DAILY_PARTITION_KEY)
            self.__class__.after = _query(postgres, "address_daily_metrics")
            yield
        finally:
            _set_tx_forked(postgres, _REORGED_TX, forked=False)

    def test_forked_tx_is_not_counted(self):
        assert self.before[BOTH_ROLES]["sent_total_transactions"] == 1
        assert self.after[BOTH_ROLES]["sent_total_transactions"] == 0
        assert (
            self.after[_REORGED_TX["toId"]]["received_total_transactions"]
            == self.before[_REORGED_TX["toId"]]["received_total_transactions"] - 1
        )


# ---------------------------------------------------------------------------
# Hourly retention
# ---------------------------------------------------------------------------


@pytest.mark.integration
class TestAddressHourlyRetention:
    @pytest.fixture(autouse=True)
    def clean(self, postgres, clean_address_metrics):  # noqa: ARG002
        _delete_address_tables(postgres)

    def test_partition_older_than_the_retention_does_nothing(self, postgres):
        result = _run(postgres, address_hourly_metrics, HOURLY_PARTITION_KEY)
        assert result.metadata["skipped"].value is True
        assert _query(postgres, "address_hourly_metrics") == {}

    def test_window_is_cut_at_the_retention_limit(self, postgres, monkeypatch):
        # The hour has transactions at 16:00:00 and at 16:59:59. A cutoff at
        # 16:30 keeps only the transactions after it.
        cutoff = HOURLY_PERIOD_START + timedelta(minutes=30)
        monkeypatch.setattr(
            assets_module, "address_hourly_retention_cutoff", lambda: cutoff,
        )
        result = _run(postgres, address_hourly_metrics, HOURLY_PARTITION_KEY)
        assert result.metadata["skipped"].value is False

        rows = _query(postgres, "address_hourly_metrics")
        expected = expected_rows(cutoff, HOURLY_PERIOD_START + timedelta(hours=1))
        assert set(rows) == set(expected)
        for address, row in expected.items():
            _assert_row(rows[address], row)

    def test_window_that_ends_at_the_limit_is_skipped(self, postgres, monkeypatch):
        monkeypatch.setattr(
            assets_module,
            "address_hourly_retention_cutoff",
            lambda: HOURLY_PERIOD_START + timedelta(hours=1),
        )
        result = _run(postgres, address_hourly_metrics, HOURLY_PARTITION_KEY)
        assert result.metadata["skipped"].value is True

    def test_cleanup_deletes_only_old_rows(self, postgres):
        now = datetime.now(UTC).replace(minute=0, second=0, microsecond=0)
        old = now - timedelta(days=31)
        recent = now - timedelta(days=29)
        with postgres.get_connection() as conn:
            for period in (old, recent):
                conn.execute(
                    text(
                        "INSERT INTO address_hourly_metrics (address, period_start) "
                        "VALUES (:a, :p)",
                    ),
                    {"a": RECEIVER_ONLY, "p": period},
                )
            conn.commit()

        with dg.build_op_context() as context:
            delete_old_address_hourly_metrics(context, postgres=postgres)

        with postgres.get_connection() as conn:
            periods = conn.execute(
                text("SELECT period_start FROM address_hourly_metrics"),
            ).scalars().all()
        assert periods == [recent.replace(tzinfo=None)]


def test_fixture_days_are_closed():
    # The all-time tests need fixture days before the current UTC day.
    assert max(_fixture_days()) < datetime.now(UTC).date().isoformat()

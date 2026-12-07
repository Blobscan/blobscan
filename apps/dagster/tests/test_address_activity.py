"""Integration tests for the address activity of the network metrics.

The address assets and then the network assets run against the containerized
database with the standard fixture data. The expected values are calculated
in Python from the fixtures (see docs/specs/network-address-metrics.md).

Run with: pytest -m integration
"""

from __future__ import annotations

from collections import defaultdict
from datetime import UTC, date, datetime, timedelta
from typing import TYPE_CHECKING, Any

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
    all_time_metrics,
    daily_metrics,
    hourly_metrics,
    monthly_metrics,
    weekly_metrics,
    yearly_metrics,
)
from analytics.defs.checks import (
    address_activity_check_result,
    find_address_activity_mismatches,
)
from analytics.defs.helpers import ADDRESS_ACTIVITY_COLUMNS, start_of_week
from tests.test_assets import (
    _FIXTURE_BOUNDARY_TIMES,
    _delete_boundaries,
    _insert_boundaries,
    get_enriched_txs,
)

if TYPE_CHECKING:
    from collections.abc import Callable

    import dagster as dg

    from analytics.defs.resources.postgres import PostgresResource

# A time before all the fixture data: with it as the retention cutoff, the
# address hourly rows and the hourly address activity of the fixtures are
# calculated.
_NO_RETENTION = datetime(2000, 1, 1, tzinfo=UTC)

_NETWORK_TABLES = (
    "hourly_metrics",
    "daily_metrics",
    "weekly_metrics",
    "monthly_metrics",
    "yearly_metrics",
    "all_time_metrics",
)
_ADDRESS_TABLES = tuple(f"address_{t}" for t in _NETWORK_TABLES)

# The columns that the category and the rollup rows have.
_DIMENSION_COLUMNS = (
    "total_active_senders",
    "total_unique_senders",
    "total_new_addresses",
)

SELF_SENDER = "0x0600000000000000000000000000000000000000"
RECEIVER_THEN_SENDER = "0x0200000000000000000000000000000000000000"
FORKED_RECEIVER = "0x0400000000000000000000000000000000000000"


# ---------------------------------------------------------------------------
# Periods
# ---------------------------------------------------------------------------


def _period_start(moment: datetime, trunc: str) -> datetime:
    moment = moment.replace(tzinfo=None)
    if trunc == "hour":
        return moment.replace(minute=0, second=0, microsecond=0)
    midnight = moment.replace(hour=0, minute=0, second=0, microsecond=0)
    if trunc == "day":
        return midnight
    if trunc == "week":
        return start_of_week(midnight)
    if trunc == "month":
        return midnight.replace(day=1)
    return midnight.replace(month=1, day=1)


def _previous_period(start: datetime, trunc: str) -> datetime:
    if trunc == "hour":
        return start - timedelta(hours=1)
    if trunc == "day":
        return start - timedelta(days=1)
    if trunc == "week":
        return start - timedelta(weeks=1)
    if trunc == "month":
        return (start - timedelta(days=1)).replace(day=1)
    return start.replace(year=start.year - 1)


def _partition_key(start: datetime, trunc: str) -> str:
    formats = {
        "hour": "%Y-%m-%dT%H:%M",
        "day": "%Y-%m-%d",
        "week": "%Y-%m-%d",
        "month": "%Y-%m",
        "year": "%Y",
    }
    return start.strftime(formats[trunc])


def _fixture_periods(trunc: str) -> list[datetime]:
    return sorted({
        _period_start(tx["blockDatetime"], trunc) for tx in get_enriched_txs()
    })


def _as_datetime(value: date | datetime) -> datetime:
    if isinstance(value, datetime):
        return value.replace(tzinfo=None)
    return datetime(value.year, value.month, value.day)  # noqa: DTZ001 - naive UTC


# ---------------------------------------------------------------------------
# Expected values
# ---------------------------------------------------------------------------


class _Activity:
    """The roles of each address in each period of one level."""

    def __init__(self, trunc: str) -> None:
        self.trunc = trunc
        self.senders: dict[datetime, set[str]] = defaultdict(set)
        self.receivers: dict[datetime, set[str]] = defaultdict(set)
        self.rollup: dict[str, str | None] = {}

        # Only canonical transactions: get_enriched_txs leaves out the forked
        # ones.
        for tx in get_enriched_txs():
            period = _period_start(tx["blockDatetime"], trunc)
            self.senders[period].add(tx["fromId"])
            self.rollup[tx["fromId"]] = tx["rollup"]
            # A self-send does not make its address a receiver.
            if tx["toId"] != tx["fromId"]:
                self.receivers[period].add(tx["toId"])
            self.rollup.setdefault(tx["toId"], None)
        for address, rollup in self._fixture_rollups().items():
            if address in self.rollup:
                self.rollup[address] = rollup

    @staticmethod
    def _fixture_rollups() -> dict[str, str | None]:
        from tests.test_assets import _FIXTURES  # noqa: PLC0415

        return {a["address"]: a["rollup"] for a in _FIXTURES["addresses"]}

    def addresses(self, period: datetime) -> set[str]:
        return self.senders[period] | self.receivers[period]

    def _first(self, by_period: Callable[[datetime], set[str]]) -> dict[str, datetime]:
        first: dict[str, datetime] = {}
        for period in sorted(set(self.senders) | set(self.receivers)):
            for address in by_period(period):
                first.setdefault(address, period)
        return first

    def _new(self, by_period: Callable[[datetime], set[str]], period) -> set[str]:
        return {a for a, p in self._first(by_period).items() if p == period}

    def _total(self, by_period: Callable[[datetime], set[str]], period) -> int:
        return sum(1 for p in self._first(by_period).values() if p <= period)

    def _churned(self, by_period: Callable[[datetime], set[str]], period) -> int:
        previous = _previous_period(period, self.trunc)
        return len(by_period(previous) - by_period(period))

    def global_row(self, period: datetime) -> dict[str, Any]:
        def senders(p: datetime) -> set[str]:
            return self.senders[p]

        def receivers(p: datetime) -> set[str]:
            return self.receivers[p]

        hourly = self.trunc == "hour"
        return {
            "total_active_senders": len(senders(period)),
            "total_active_receivers": len(receivers(period)),
            "total_active_addresses": len(self.addresses(period)),
            "total_unique_senders": len(self._new(senders, period)),
            "total_unique_receivers": len(self._new(receivers, period)),
            "total_new_addresses": len(self._new(self.addresses, period)),
            "total_churned_senders": (
                None if hourly else self._churned(senders, period)
            ),
            "total_churned_receivers": (
                None if hourly else self._churned(receivers, period)
            ),
            "total_churned_addresses": (
                None if hourly else self._churned(self.addresses, period)
            ),
            "total_senders": self._total(senders, period),
            "total_receivers": self._total(receivers, period),
            "total_addresses": self._total(self.addresses, period),
            "total_active_rollups": len({
                self.rollup[a] for a in senders(period) if self.rollup[a]
            }),
        }

    def dimension_row(
        self, period: datetime, category: str | None, rollup: str | None,
    ) -> dict[str, Any]:
        def matches(address: str) -> bool:
            value = self.rollup[address]
            if rollup is not None:
                return (value or "").lower() == rollup
            return ("rollup" if value else "other") == category

        def senders(p: datetime) -> set[str]:
            return self.senders[p]

        return {
            "total_active_senders": sum(1 for a in senders(period) if matches(a)),
            "total_unique_senders": sum(
                1 for a in self._new(senders, period) if matches(a)
            ),
            "total_new_addresses": sum(
                1 for a in self._new(self.addresses, period) if matches(a)
            ),
        }


def _all_time_expected() -> dict[str, Any]:
    senders = {tx["fromId"] for tx in get_enriched_txs()}
    receivers = {
        tx["toId"] for tx in get_enriched_txs() if tx["toId"] != tx["fromId"]
    }
    addresses = senders | receivers
    rollups = _Activity._fixture_rollups()  # noqa: SLF001
    return {
        "total_active_senders": len(senders),
        "total_active_receivers": len(receivers),
        "total_active_addresses": len(addresses),
        "total_unique_senders": len(senders),
        "total_unique_receivers": len(receivers),
        "total_new_addresses": len(addresses),
        "total_churned_senders": None,
        "total_churned_receivers": None,
        "total_churned_addresses": None,
        "total_senders": len(senders),
        "total_receivers": len(receivers),
        "total_addresses": len(addresses),
        "total_active_rollups": len({rollups[a] for a in senders if rollups[a]}),
    }


# ---------------------------------------------------------------------------
# Setup
# ---------------------------------------------------------------------------


def _run(
    postgres: PostgresResource, asset: dg.AssetsDefinition, key: str | None = None,
):
    import dagster as dg  # noqa: PLC0415

    if key is None:
        return asset(postgres=postgres)
    return asset(context=dg.build_asset_context(partition_key=key), postgres=postgres)


def _run_level(
    postgres: PostgresResource, trunc: str, assets: list[dg.AssetsDefinition],
) -> None:
    for period in _fixture_periods(trunc):
        for asset in assets:
            _run(postgres, asset, _partition_key(period, trunc))


def _seed(postgres: PostgresResource) -> None:
    """Run the address levels, and then the network levels."""
    _run_level(postgres, "hour", [address_hourly_metrics])
    _run_level(postgres, "day", [address_daily_metrics])
    _run_level(postgres, "week", [address_weekly_metrics])
    _run_level(postgres, "month", [address_monthly_metrics])
    _run_level(postgres, "year", [address_yearly_metrics])
    _run(postgres, address_all_time_metrics)

    _run_level(postgres, "hour", [hourly_metrics])
    _run_level(postgres, "day", [daily_metrics])
    _run_level(postgres, "week", [weekly_metrics])
    _run_level(postgres, "month", [monthly_metrics])
    _run_level(postgres, "year", [yearly_metrics])
    _run(postgres, all_time_metrics)


def _delete_tables(postgres: PostgresResource) -> None:
    with postgres.get_connection() as conn:
        for table in (*_NETWORK_TABLES, *_ADDRESS_TABLES):
            conn.execute(text(f"DELETE FROM {table}"))  # noqa: S608
        conn.commit()


def _rows(postgres: PostgresResource, table: str) -> list[dict[str, Any]]:
    with postgres.get_connection() as conn:
        return [
            dict(row)
            for row in conn.execute(
                text(f"SELECT * FROM {table}"),  # noqa: S608
            ).mappings()
        ]


@pytest.fixture(scope="module", autouse=True)
def fixture_boundaries(postgres):
    """Give the hours of the fixture blocks their block time boundaries."""
    _insert_boundaries(postgres, _FIXTURE_BOUNDARY_TIMES)
    yield
    _delete_boundaries(postgres, _FIXTURE_BOUNDARY_TIMES)


@pytest.fixture(scope="module")
def no_retention():
    """Keep every hour, so the fixture hours are not skipped."""
    with pytest.MonkeyPatch.context() as mp:
        mp.setattr(
            assets_module, "address_hourly_retention_cutoff", lambda: _NO_RETENTION,
        )
        mp.setattr(assets_module, "address_activity_cutoff", lambda: _NO_RETENTION)
        yield


@pytest.fixture(scope="module")
def seeded(postgres, no_retention):  # noqa: ARG001
    _delete_tables(postgres)
    _seed(postgres)
    yield
    _delete_tables(postgres)


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

_LEVELS = [
    ("hourly_metrics", "hour"),
    ("daily_metrics", "day"),
    ("weekly_metrics", "week"),
    ("monthly_metrics", "month"),
    ("yearly_metrics", "year"),
]


@pytest.mark.integration
@pytest.mark.usefixtures("seeded")
class TestPeriods:
    @pytest.mark.parametrize(("table", "trunc"), _LEVELS)
    def test_global_rows(self, postgres, table, trunc):
        activity = _Activity(trunc)
        rows = [
            r for r in _rows(postgres, table)
            if r["category"] is None and r["rollup"] is None
        ]
        assert {_as_datetime(r["period_start"]) for r in rows} == set(
            _fixture_periods(trunc),
        )
        for row in rows:
            period = _as_datetime(row["period_start"])
            actual = {c: row[c] for c in ADDRESS_ACTIVITY_COLUMNS}
            assert actual == activity.global_row(period), period

    @pytest.mark.parametrize(("table", "trunc"), _LEVELS)
    def test_dimension_rows(self, postgres, table, trunc):
        activity = _Activity(trunc)
        rows = [
            r for r in _rows(postgres, table)
            if r["category"] is not None or r["rollup"] is not None
        ]
        assert rows
        for row in rows:
            period = _as_datetime(row["period_start"])
            expected = activity.dimension_row(period, row["category"], row["rollup"])
            for column in ADDRESS_ACTIVITY_COLUMNS:
                key = (period, row["category"], row["rollup"], column)
                assert row[column] == expected.get(column), key

    def test_all_time_global_row(self, postgres):
        [row] = [
            r for r in _rows(postgres, "all_time_metrics")
            if r["category"] is None and r["rollup"] is None
        ]
        actual = {c: row[c] for c in ADDRESS_ACTIVITY_COLUMNS}
        assert actual == _all_time_expected()

    def test_all_time_rollup_rows_have_only_their_columns(self, postgres):
        rows = [
            r for r in _rows(postgres, "all_time_metrics") if r["rollup"] is not None
        ]
        assert rows
        for row in rows:
            assert row["total_active_senders"] == row["total_unique_senders"] == 1
            assert row["total_new_addresses"] == 1
            for column in set(ADDRESS_ACTIVITY_COLUMNS) - set(_DIMENSION_COLUMNS):
                assert row[column] is None, column

    def test_self_sender_is_not_a_receiver(self, postgres):
        # 0x06 sends to itself, to 0x02 and to 0x07 on 2025-02-05.
        [row] = [
            r for r in _rows(postgres, "daily_metrics")
            if r["category"] is None and r["rollup"] is None
            and _as_datetime(r["period_start"]) == datetime(2025, 2, 5)  # noqa: DTZ001
        ]
        receivers = _Activity("day").receivers[datetime(2025, 2, 5)]  # noqa: DTZ001
        assert SELF_SENDER not in receivers
        assert row["total_active_receivers"] == len(receivers)

    def test_new_sender_that_received_before_is_not_a_new_address(self, postgres):
        # 0x02 receives from 2024-01-01, and sends first on 2025-02-05.
        day = datetime(2025, 2, 5)  # noqa: DTZ001
        activity = _Activity("day")
        assert RECEIVER_THEN_SENDER in activity._new(  # noqa: SLF001
            lambda p: activity.senders[p], day,
        )
        assert RECEIVER_THEN_SENDER not in activity._new(  # noqa: SLF001
            activity.addresses, day,
        )
        [row] = [
            r for r in _rows(postgres, "daily_metrics")
            if r["category"] is None and r["rollup"] is None
            and _as_datetime(r["period_start"]) == day
        ]
        assert row["total_unique_senders"] > row["total_new_addresses"]

    def test_forked_transaction_does_not_make_a_receiver(self, postgres):
        # The only transaction to 0x04 (0x02 -> 0x04) is forked.
        hour = datetime(2025, 2, 5, 16)  # noqa: DTZ001
        receivers = _Activity("hour").receivers[hour]
        assert FORKED_RECEIVER not in receivers
        [row] = [
            r for r in _rows(postgres, "hourly_metrics")
            if r["category"] is None and r["rollup"] is None
            and r["period_start"] == hour
        ]
        assert row["total_active_receivers"] == len(receivers)

    def test_check_passes(self, postgres):
        with postgres.get_connection() as conn:
            rows = find_address_activity_mismatches(
                conn, date(2024, 1, 1), date(2025, 3, 1),
            )
        assert rows == []
        assert address_activity_check_result(
            rows, date(2024, 1, 1), date(2025, 3, 1),
        ).passed


@pytest.mark.integration
class TestCheckFindsMismatches:
    @pytest.fixture(autouse=True)
    def _seed(self, postgres, no_retention):  # noqa: ARG002
        _delete_tables(postgres)
        _seed(postgres)
        yield
        _delete_tables(postgres)

    def test_total_that_does_not_follow_the_new_values(self, postgres):
        with postgres.get_connection() as conn:
            conn.execute(
                text(
                    "UPDATE daily_metrics SET total_addresses = total_addresses + 1"
                    " WHERE category IS NULL AND rollup IS NULL"
                    " AND period_start = '2025-01-31'",
                ),
            )
            conn.commit()
            rows = find_address_activity_mismatches(
                conn, date(2024, 1, 1), date(2025, 3, 1),
            )
        # The changed day, and the next day, whose total no longer follows it.
        assert [(r["period_start"].date(), r["columns"]) for r in rows] == [
            (date(2025, 1, 31), ["total_addresses"]),
            (date(2025, 2, 1), ["total_addresses"]),
        ]
        result = address_activity_check_result(
            rows, date(2024, 1, 1), date(2025, 3, 1),
        )
        assert not result.passed

    def test_active_addresses_out_of_range(self, postgres):
        with postgres.get_connection() as conn:
            conn.execute(
                text(
                    "UPDATE daily_metrics SET total_active_addresses = 0"
                    " WHERE category IS NULL AND rollup IS NULL"
                    " AND period_start = '2025-02-05'",
                ),
            )
            conn.commit()
            rows = find_address_activity_mismatches(
                conn, date(2024, 1, 1), date(2025, 3, 1),
            )
        assert len(rows) == 1
        assert "total_active_addresses" in rows[0]["columns"]
        assert "total_new_addresses" in rows[0]["columns"]


@pytest.mark.integration
class TestHourlyRetention:
    """An hour older than the retention keeps its address activity."""

    HOUR = "2025-02-05T16:00"

    @pytest.fixture(autouse=True)
    def _seed(self, postgres, no_retention):  # noqa: ARG002
        _delete_tables(postgres)
        _seed(postgres)
        yield
        _delete_tables(postgres)

    def _hour_rows(self, postgres) -> dict[tuple, dict[str, Any]]:
        start = datetime(2025, 2, 5, 16)  # noqa: DTZ001
        return {
            (r["category"], r["rollup"]): {c: r[c] for c in ADDRESS_ACTIVITY_COLUMNS}
            for r in _rows(postgres, "hourly_metrics")
            if r["period_start"] == start
        }

    def test_rerun_keeps_the_activity(self, postgres, monkeypatch):
        before = self._hour_rows(postgres)
        assert before[(None, None)]["total_active_senders"]
        # The real cutoff: the fixture hour is older than the retention.
        monkeypatch.setattr(
            assets_module,
            "address_activity_cutoff",
            lambda: datetime.now(UTC).replace(minute=0, second=0, microsecond=0),
        )
        _run(postgres, hourly_metrics, self.HOUR)
        assert self._hour_rows(postgres) == before

    def test_first_run_after_the_retention_has_no_activity(
        self, postgres, monkeypatch,
    ):
        with postgres.get_connection() as conn:
            conn.execute(text("DELETE FROM hourly_metrics"))
            conn.commit()
        monkeypatch.setattr(
            assets_module,
            "address_activity_cutoff",
            lambda: datetime.now(UTC).replace(minute=0, second=0, microsecond=0),
        )
        _run(postgres, hourly_metrics, self.HOUR)
        rows = self._hour_rows(postgres)
        assert rows
        for values in rows.values():
            assert all(value is None for value in values.values())

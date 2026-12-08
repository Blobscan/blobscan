"""Setup and expected values for the tests of the address activity.

The address assets and then the network assets run against the containerized
database with the standard fixture data. The expected values are calculated
in Python from the fixtures (see docs/specs/network-address-metrics.md).
"""

from __future__ import annotations

from collections import defaultdict
from contextlib import contextmanager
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
from analytics.defs.helpers import start_of_week
from tests.test_assets import (
    _FIXTURE_BOUNDARY_TIMES,
    _FIXTURES,
    _delete_boundaries,
    _insert_boundaries,
    get_enriched_txs,
)

if TYPE_CHECKING:
    from collections.abc import Callable, Iterator

    import dagster as dg

    from analytics.defs.resources.postgres import PostgresResource

# A time before all the fixture data: with it as the retention cutoff, the
# address hourly rows and the hourly address activity of the fixtures are
# calculated.
NO_RETENTION = datetime(2000, 1, 1, tzinfo=UTC)

NETWORK_TABLES = (
    "hourly_metrics",
    "daily_metrics",
    "weekly_metrics",
    "monthly_metrics",
    "yearly_metrics",
    "all_time_metrics",
)
ADDRESS_TABLES = tuple(f"address_{t}" for t in NETWORK_TABLES)

# The columns that the category and the rollup rows have.
DIMENSION_COLUMNS = (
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


def period_start(moment: datetime, trunc: str) -> datetime:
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


def previous_period(start: datetime, trunc: str) -> datetime:
    if trunc == "hour":
        return start - timedelta(hours=1)
    if trunc == "day":
        return start - timedelta(days=1)
    if trunc == "week":
        return start - timedelta(weeks=1)
    if trunc == "month":
        return (start - timedelta(days=1)).replace(day=1)
    return start.replace(year=start.year - 1)


def partition_key(start: datetime, trunc: str) -> str:
    formats = {
        "hour": "%Y-%m-%dT%H:%M",
        "day": "%Y-%m-%d",
        "week": "%Y-%m-%d",
        "month": "%Y-%m",
        "year": "%Y",
    }
    return start.strftime(formats[trunc])


def fixture_periods(trunc: str) -> list[datetime]:
    return sorted({
        period_start(tx["blockDatetime"], trunc) for tx in get_enriched_txs()
    })


def as_datetime(value: date | datetime) -> datetime:
    if isinstance(value, datetime):
        return value.replace(tzinfo=None)
    return datetime(value.year, value.month, value.day)  # noqa: DTZ001 - naive UTC


# ---------------------------------------------------------------------------
# Expected values
# ---------------------------------------------------------------------------


class Activity:
    """The roles of each address in each period of one level."""

    def __init__(self, trunc: str) -> None:
        """Read the roles of the fixture transactions, per ``trunc`` period."""
        self.trunc = trunc
        self.senders: dict[datetime, set[str]] = defaultdict(set)
        self.receivers: dict[datetime, set[str]] = defaultdict(set)
        self.rollup: dict[str, str | None] = {}

        # Only canonical transactions: get_enriched_txs leaves out the forked
        # ones.
        for tx in get_enriched_txs():
            period = period_start(tx["blockDatetime"], trunc)
            self.senders[period].add(tx["fromId"])
            self.rollup[tx["fromId"]] = tx["rollup"]
            # A self-send does not make its address a receiver.
            if tx["toId"] != tx["fromId"]:
                self.receivers[period].add(tx["toId"])
            self.rollup.setdefault(tx["toId"], None)
        for address, rollup in self.fixture_rollups().items():
            if address in self.rollup:
                self.rollup[address] = rollup

    @staticmethod
    def fixture_rollups() -> dict[str, str | None]:
        return {a["address"]: a["rollup"] for a in _FIXTURES["addresses"]}

    def addresses(self, period: datetime) -> set[str]:
        return self.senders[period] | self.receivers[period]

    def first(self, by_period: Callable[[datetime], set[str]]) -> dict[str, datetime]:
        first: dict[str, datetime] = {}
        for period in sorted(set(self.senders) | set(self.receivers)):
            for address in by_period(period):
                first.setdefault(address, period)
        return first

    def new(self, by_period: Callable[[datetime], set[str]], period) -> set[str]:
        return {a for a, p in self.first(by_period).items() if p == period}

    def total(self, by_period: Callable[[datetime], set[str]], period) -> int:
        return sum(1 for p in self.first(by_period).values() if p <= period)

    def churned(self, by_period: Callable[[datetime], set[str]], period) -> int:
        previous = previous_period(period, self.trunc)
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
            "total_unique_senders": len(self.new(senders, period)),
            "total_unique_receivers": len(self.new(receivers, period)),
            "total_new_addresses": len(self.new(self.addresses, period)),
            "total_churned_senders": (
                None if hourly else self.churned(senders, period)
            ),
            "total_churned_receivers": (
                None if hourly else self.churned(receivers, period)
            ),
            "total_churned_addresses": (
                None if hourly else self.churned(self.addresses, period)
            ),
            "total_senders": self.total(senders, period),
            "total_receivers": self.total(receivers, period),
            "total_addresses": self.total(self.addresses, period),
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
                1 for a in self.new(senders, period) if matches(a)
            ),
            # Only the new addresses that sent in the period.
            "total_new_addresses": sum(
                1
                for a in self.new(self.addresses, period) & senders(period)
                if matches(a)
            ),
        }


def all_time_expected() -> dict[str, Any]:
    senders = {tx["fromId"] for tx in get_enriched_txs()}
    receivers = {
        tx["toId"] for tx in get_enriched_txs() if tx["toId"] != tx["fromId"]
    }
    addresses = senders | receivers
    rollups = Activity.fixture_rollups()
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


def run(
    postgres: PostgresResource, asset: dg.AssetsDefinition, key: str | None = None,
):
    import dagster as dg  # noqa: PLC0415

    if key is None:
        return asset(postgres=postgres)
    return asset(context=dg.build_asset_context(partition_key=key), postgres=postgres)


def run_level(
    postgres: PostgresResource, trunc: str, assets: list[dg.AssetsDefinition],
) -> None:
    for period in fixture_periods(trunc):
        for asset in assets:
            run(postgres, asset, partition_key(period, trunc))


def seed(postgres: PostgresResource) -> None:
    """Run the address levels, and then the network levels."""
    run_level(postgres, "hour", [address_hourly_metrics])
    run_level(postgres, "day", [address_daily_metrics])
    run_level(postgres, "week", [address_weekly_metrics])
    run_level(postgres, "month", [address_monthly_metrics])
    run_level(postgres, "year", [address_yearly_metrics])
    run(postgres, address_all_time_metrics)

    run_level(postgres, "hour", [hourly_metrics])
    run_level(postgres, "day", [daily_metrics])
    run_level(postgres, "week", [weekly_metrics])
    run_level(postgres, "month", [monthly_metrics])
    run_level(postgres, "year", [yearly_metrics])
    run(postgres, all_time_metrics)


def delete_tables(postgres: PostgresResource) -> None:
    with postgres.get_connection() as conn:
        for table in (*NETWORK_TABLES, *ADDRESS_TABLES):
            conn.execute(text(f"DELETE FROM {table}"))  # noqa: S608
        conn.commit()


def rows(postgres: PostgresResource, table: str) -> list[dict[str, Any]]:
    with postgres.get_connection() as conn:
        return [
            dict(row)
            for row in conn.execute(
                text(f"SELECT * FROM {table}"),  # noqa: S608
            ).mappings()
        ]


@contextmanager
def seeded_address_activity(postgres: PostgresResource) -> Iterator[None]:
    """Seed the address and the network metrics, with no retention limit.

    The fixture hours get their block time boundaries, and every hour is
    kept, so the fixture hours are not skipped. The tables are empty after.
    """
    _insert_boundaries(postgres, _FIXTURE_BOUNDARY_TIMES)
    try:
        with pytest.MonkeyPatch.context() as mp:
            mp.setattr(
                assets_module,
                "address_hourly_retention_cutoff",
                lambda: NO_RETENTION,
            )
            mp.setattr(assets_module, "address_activity_cutoff", lambda: NO_RETENTION)
            delete_tables(postgres)
            seed(postgres)
            yield
    finally:
        delete_tables(postgres)
        _delete_boundaries(postgres, _FIXTURE_BOUNDARY_TIMES)

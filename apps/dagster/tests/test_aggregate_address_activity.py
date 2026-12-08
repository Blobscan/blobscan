"""Integration tests for aggregate_address_activity.sql and its all-time SQL.

The address assets and then the network assets run against the containerized
database with the standard fixture data. The expected values are calculated
in Python from the fixtures (see docs/specs/network-address-metrics.md).

Run with: pytest -m integration
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import text

from analytics.defs.assets import all_time_metrics, daily_metrics, hourly_metrics
from analytics.defs.helpers import (
    ADDRESS_ACTIVITY_COLUMNS,
    build_address_activity_sql,
)
from tests.address_activity_setup import (
    DIMENSION_COLUMNS,
    Activity,
    all_time_expected,
    as_datetime,
    fixture_periods,
    rows,
    run,
    seeded_address_activity,
)

SELF_SENDER = "0x0600000000000000000000000000000000000000"
RECEIVER_THEN_SENDER = "0x0200000000000000000000000000000000000000"
FORKED_RECEIVER = "0x0400000000000000000000000000000000000000"
EARLY_SENDER = "0x0100000000000000000000000000000000000000"
# An address that only receives in the fixtures.
ONLY_RECEIVER = "0x0700000000000000000000000000000000000000"
# An address that is not in the fixtures.
NEW_ADDRESS = "0x0f00000000000000000000000000000000000000"

_LEVELS = [
    ("hourly_metrics", "hour"),
    ("daily_metrics", "day"),
    ("weekly_metrics", "week"),
    ("monthly_metrics", "month"),
    ("yearly_metrics", "year"),
]


@pytest.fixture(scope="module")
def seeded(postgres):
    with seeded_address_activity(postgres):
        yield


@pytest.fixture
def reseeded(postgres):
    """Seed again for a test that changes the tables."""
    with seeded_address_activity(postgres):
        yield


def _global_row(postgres, table: str, period: datetime) -> dict:
    [row] = [
        r for r in rows(postgres, table)
        if r["category"] is None and r["rollup"] is None
        and as_datetime(r["period_start"]) == period
    ]
    return row


@pytest.mark.integration
@pytest.mark.usefixtures("seeded")
class TestPeriods:
    @pytest.mark.parametrize(("table", "trunc"), _LEVELS)
    def test_global_rows(self, postgres, table, trunc):
        activity = Activity(trunc)
        global_rows = [
            r for r in rows(postgres, table)
            if r["category"] is None and r["rollup"] is None
        ]
        assert {as_datetime(r["period_start"]) for r in global_rows} == set(
            fixture_periods(trunc),
        )
        for row in global_rows:
            period = as_datetime(row["period_start"])
            actual = {c: row[c] for c in ADDRESS_ACTIVITY_COLUMNS}
            assert actual == activity.global_row(period), period

    @pytest.mark.parametrize(("table", "trunc"), _LEVELS)
    def test_dimension_rows(self, postgres, table, trunc):
        activity = Activity(trunc)
        dimension_rows = [
            r for r in rows(postgres, table)
            if r["category"] is not None or r["rollup"] is not None
        ]
        assert dimension_rows
        for row in dimension_rows:
            period = as_datetime(row["period_start"])
            expected = activity.dimension_row(period, row["category"], row["rollup"])
            for column in ADDRESS_ACTIVITY_COLUMNS:
                key = (period, row["category"], row["rollup"], column)
                assert row[column] == expected.get(column), key

    def test_all_time_global_row(self, postgres):
        [row] = [
            r for r in rows(postgres, "all_time_metrics")
            if r["category"] is None and r["rollup"] is None
        ]
        actual = {c: row[c] for c in ADDRESS_ACTIVITY_COLUMNS}
        assert actual == all_time_expected()

    def test_all_time_rollup_rows_have_only_their_columns(self, postgres):
        rollup_rows = [
            r for r in rows(postgres, "all_time_metrics") if r["rollup"] is not None
        ]
        assert rollup_rows
        for row in rollup_rows:
            assert row["total_active_senders"] == row["total_unique_senders"] == 1
            assert row["total_new_addresses"] == 1
            for column in set(ADDRESS_ACTIVITY_COLUMNS) - set(DIMENSION_COLUMNS):
                assert row[column] is None, column

    def test_dimension_rows_count_only_the_new_addresses_that_sent(self, postgres):
        # 0x07 only receives. It is new on 2024-12-31, but no category row
        # counts it.
        day = datetime(2024, 12, 31)  # noqa: DTZ001
        activity = Activity("day")
        assert ONLY_RECEIVER in activity.new(activity.addresses, day)
        category_rows = [
            r for r in rows(postgres, "daily_metrics")
            if r["category"] is not None and as_datetime(r["period_start"]) == day
        ]
        new_senders = activity.new(activity.addresses, day) & activity.senders[day]
        assert sum(r["total_new_addresses"] for r in category_rows) == len(
            new_senders,
        )
        assert _global_row(postgres, "daily_metrics", day)[
            "total_new_addresses"
        ] == len(activity.new(activity.addresses, day))

    def test_self_sender_is_not_a_receiver(self, postgres):
        # 0x06 sends to itself, to 0x02 and to 0x07 on 2025-02-05.
        day = datetime(2025, 2, 5)  # noqa: DTZ001
        receivers = Activity("day").receivers[day]
        assert SELF_SENDER not in receivers
        row = _global_row(postgres, "daily_metrics", day)
        assert row["total_active_receivers"] == len(receivers)

    def test_new_sender_that_received_before_is_not_a_new_address(self, postgres):
        # 0x02 receives from 2024-01-01, and sends first on 2025-02-05.
        day = datetime(2025, 2, 5)  # noqa: DTZ001
        activity = Activity("day")
        assert RECEIVER_THEN_SENDER in activity.new(
            lambda p: activity.senders[p], day,
        )
        assert RECEIVER_THEN_SENDER not in activity.new(activity.addresses, day)
        row = _global_row(postgres, "daily_metrics", day)
        assert row["total_unique_senders"] > row["total_new_addresses"]

    def test_hour_with_activity_on_an_earlier_day(self, postgres):
        # 0x01 sends on 2024-01-01, and again in this hour.
        hour = datetime(2025, 2, 5, 16)  # noqa: DTZ001
        activity = Activity("hour")
        assert EARLY_SENDER in activity.senders[hour]
        assert EARLY_SENDER not in activity.new(lambda p: activity.senders[p], hour)
        row = _global_row(postgres, "hourly_metrics", hour)
        expected = activity.global_row(hour)
        for column in ("total_unique_senders", "total_new_addresses", "total_senders"):
            assert row[column] == expected[column], column

    def test_forked_transaction_does_not_make_a_receiver(self, postgres):
        # The only transaction to 0x04 (0x02 -> 0x04) is forked.
        hour = datetime(2025, 2, 5, 16)  # noqa: DTZ001
        receivers = Activity("hour").receivers[hour]
        assert FORKED_RECEIVER not in receivers
        row = _global_row(postgres, "hourly_metrics", hour)
        assert row["total_active_receivers"] == len(receivers)


@pytest.mark.integration
@pytest.mark.usefixtures("reseeded")
class TestChangedData:
    def test_hour_reads_the_hours_of_the_day_before(self, postgres):
        # Without daily and all-time rows, the hour still knows the addresses
        # of the hours of 2025-01-31. 0x01 sends on that day, so it is not
        # new. 0x04 sent only on an earlier day, so it is new here.
        hour = datetime(2025, 2, 1, 12)  # noqa: DTZ001
        with postgres.get_connection() as conn:
            conn.execute(text("DELETE FROM address_daily_metrics"))
            conn.execute(text("DELETE FROM address_all_time_metrics"))
            conn.commit()

        run(postgres, hourly_metrics, "2025-02-01T12:00")

        activity = Activity("hour")
        day_before = datetime(2025, 1, 31)  # noqa: DTZ001
        earlier = set().union(
            *(activity.senders[p] for p in activity.senders if day_before <= p < hour),
        )
        assert EARLY_SENDER in earlier
        row = _global_row(postgres, "hourly_metrics", hour)
        assert row["total_unique_senders"] == len(activity.senders[hour] - earlier)

    def test_reads_the_daily_rows_without_all_time_rows(self, postgres):
        day = datetime(2025, 2, 5)  # noqa: DTZ001
        with postgres.get_connection() as conn:
            conn.execute(text("DELETE FROM address_all_time_metrics"))
            conn.commit()

        run(postgres, daily_metrics, "2025-02-05")

        row = _global_row(postgres, "daily_metrics", day)
        actual = {c: row[c] for c in ADDRESS_ACTIVITY_COLUMNS}
        assert actual == Activity("day").global_row(day)

    def test_self_sender_that_receives_later_is_a_new_receiver(self, postgres):
        # 0x06 receives only its own transactions in the fixtures. Today it
        # receives a transaction of another address, so it becomes a receiver.
        today = datetime.now(UTC).date()
        with postgres.get_connection() as conn:
            conn.execute(
                text(
                    "INSERT INTO address_daily_metrics"
                    " (address, period_start, received_total_transactions)"
                    " VALUES (:address, :day, 1)",
                ),
                {"address": SELF_SENDER, "day": today},
            )
            conn.execute(
                text("INSERT INTO daily_metrics (period_start) VALUES (:day)"),
                {"day": today},
            )
            conn.execute(
                build_address_activity_sql(
                    "address_daily_metrics", "daily_metrics", "day",
                ),
                {"from": today, "to": today + timedelta(days=1)},
            )
            conn.commit()

        row = _global_row(
            postgres, "daily_metrics", datetime(today.year, today.month, today.day),  # noqa: DTZ001
        )
        assert row["total_active_receivers"] == 1
        assert row["total_unique_receivers"] == 1
        assert row["total_new_addresses"] == 0

    def test_churned_is_null_for_the_current_period(self, postgres):
        today = datetime.now(UTC).date()
        with postgres.get_connection() as conn:
            conn.execute(
                text(
                    "INSERT INTO address_daily_metrics"
                    " (address, period_start, sent_total_transactions)"
                    " VALUES (:address, :day, 1)",
                ),
                {"address": EARLY_SENDER, "day": today},
            )
            conn.execute(
                text("INSERT INTO daily_metrics (period_start) VALUES (:day)"),
                {"day": today},
            )
            conn.execute(
                build_address_activity_sql(
                    "address_daily_metrics", "daily_metrics", "day",
                ),
                {"from": today, "to": today + timedelta(days=1)},
            )
            conn.commit()

        row = _global_row(
            postgres, "daily_metrics", datetime(today.year, today.month, today.day),  # noqa: DTZ001
        )
        assert row["total_active_senders"] == 1
        assert row["total_churned_senders"] is None
        assert row["total_churned_receivers"] is None
        assert row["total_churned_addresses"] is None

    def test_period_without_address_rows_keeps_the_totals(self, postgres):
        # The day after the last fixture day has a global row (for example,
        # from the ETH price) and no address row. It has no active and no new
        # addresses, it keeps the totals, and all the active addresses of the
        # day before it are churned.
        activity = Activity("day")
        last_day = max(fixture_periods("day"))
        day = last_day + timedelta(days=1)
        with postgres.get_connection() as conn:
            conn.execute(
                text("INSERT INTO daily_metrics (period_start) VALUES (:day)"),
                {"day": day},
            )
            conn.execute(
                build_address_activity_sql(
                    "address_daily_metrics", "daily_metrics", "day",
                ),
                {"from": day, "to": day + timedelta(days=1)},
            )
            conn.commit()

        row = _global_row(postgres, "daily_metrics", day)
        last = activity.global_row(last_day)
        assert last["total_active_addresses"] > 0
        assert {c: row[c] for c in ADDRESS_ACTIVITY_COLUMNS} == {
            "total_active_senders": 0,
            "total_active_receivers": 0,
            "total_active_addresses": 0,
            "total_unique_senders": 0,
            "total_unique_receivers": 0,
            "total_new_addresses": 0,
            "total_churned_senders": last["total_active_senders"],
            "total_churned_receivers": last["total_active_receivers"],
            "total_churned_addresses": last["total_active_addresses"],
            "total_senders": last["total_senders"],
            "total_receivers": last["total_receivers"],
            "total_addresses": last["total_addresses"],
            "total_active_rollups": 0,
        }

    def test_all_time_rows_add_the_current_day_once_for_each_role(self, postgres):
        # The current day is after aggregated_until. Each address of the day
        # adds a role only when its all-time row does not have that role:
        # - 0x01 is an all-time sender, and sends: it adds nothing.
        # - 0x07 only receives in the fixtures, and sends: a new sender.
        # - 0x06 is a self-sender, and receives: a new receiver.
        # - NEW_ADDRESS has no all-time row, and sends: a new sender and a new
        #   address, in the BASE rollup.
        today = datetime.now(UTC).date()
        with postgres.get_connection() as conn:
            conn.execute(
                text("INSERT INTO address (address, rollup) VALUES (:a, 'base')"),
                {"a": NEW_ADDRESS},
            )
            conn.execute(
                text(
                    "INSERT INTO address_daily_metrics (address, period_start,"
                    " sent_total_transactions, received_total_transactions)"
                    " VALUES (:a, :day, :sent, :received)",
                ),
                [
                    {"a": EARLY_SENDER, "day": today, "sent": 1, "received": 0},
                    {"a": ONLY_RECEIVER, "day": today, "sent": 1, "received": 0},
                    {"a": SELF_SENDER, "day": today, "sent": 0, "received": 1},
                    {"a": NEW_ADDRESS, "day": today, "sent": 1, "received": 0},
                ],
            )
            conn.commit()

        try:
            before = {
                (r["category"], r["rollup"]): r
                for r in rows(postgres, "all_time_metrics")
            }
            run(postgres, all_time_metrics)
            after = {
                (r["category"], r["rollup"]): r
                for r in rows(postgres, "all_time_metrics")
            }
        finally:
            with postgres.get_connection() as conn:
                conn.execute(
                    text("DELETE FROM address_daily_metrics WHERE address = :a"),
                    {"a": NEW_ADDRESS},
                )
                conn.execute(
                    text("DELETE FROM address WHERE address = :a"),
                    {"a": NEW_ADDRESS},
                )
                conn.commit()

        expected = all_time_expected()
        expected.update(
            {
                column: expected[column] + 2
                for column in (
                    "total_active_senders", "total_unique_senders", "total_senders",
                )
            },
        )
        expected.update(
            {
                column: expected[column] + 1
                for column in (
                    "total_active_receivers", "total_unique_receivers",
                    "total_receivers", "total_active_addresses",
                    "total_new_addresses", "total_addresses",
                )
            },
        )
        actual = {c: after[(None, None)][c] for c in ADDRESS_ACTIVITY_COLUMNS}
        assert actual == expected

        added = {("other", None): 1, ("rollup", None): 1, (None, "base"): 1}
        for key, row in after.items():
            if key == (None, None):
                continue
            for column in DIMENSION_COLUMNS:
                assert row[column] == before[key][column] + added.get(key, 0), (
                    key, column,
                )

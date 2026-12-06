"""Integration tests for the temporal metrics Dagster assets.

Each asset (hourly, daily, weekly, monthly, yearly) runs aggregate SQL for a
given partition window and upserts the results into the corresponding table.
These tests execute the real asset functions against a live (containerized)
database seeded with the standard fixture data.

Run with: pytest -m integration
"""

from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path
from typing import TYPE_CHECKING, NamedTuple

import dagster as dg
import pytest
from sqlalchemy import text

from analytics.defs.assets import (
    all_time_metrics,
    daily_metrics,
    hourly_metrics,
    monthly_metrics,
    weekly_metrics,
    yearly_metrics,
)
from analytics.defs.resources.postgres import PostgresResource

if TYPE_CHECKING:
    from collections.abc import Callable

# ---------------------------------------------------------------------------
# Partition constants derived from the seeded test data
# ---------------------------------------------------------------------------

HOURLY_PARTITION_KEY = "2025-02-05T16:00"
HOURLY_PERIOD_START = datetime(2025, 2, 5, 16, 0, 0, tzinfo=UTC)
HOURLY_PERIOD_END = HOURLY_PERIOD_START + timedelta(hours=1)

DAILY_PARTITION_KEY = "2025-02-01"
DAILY_PERIOD_START = datetime(2025, 2, 1, 0, 0, 0, tzinfo=UTC)
DAILY_PERIOD_END = DAILY_PERIOD_START + timedelta(days=1)

# 2025-02-05 is a Wednesday; weekly partitions start on Monday (day_offset=1).
WEEKLY_PARTITION_KEY = "2025-02-03"
WEEKLY_PERIOD_START = datetime(2025, 2, 3, 0, 0, 0, tzinfo=UTC)
WEEKLY_PERIOD_END = WEEKLY_PERIOD_START + timedelta(days=7)

MONTHLY_PARTITION_KEY = "2025-01"
MONTHLY_PERIOD_START = datetime(2025, 1, 1, 0, 0, 0, tzinfo=UTC)
MONTHLY_PERIOD_END = datetime(2025, 2, 1, 0, 0, 0, tzinfo=UTC)

YEARLY_PARTITION_KEY = "2024"
YEARLY_PERIOD_START = datetime(2024, 1, 1, 0, 0, 0, tzinfo=UTC)
YEARLY_PERIOD_END = datetime(2025, 1, 1, 0, 0, 0, tzinfo=UTC)


# An arbitrary period that has no fixture data — used to assert isolation.
DIFFERENT_PERIOD_START = datetime(2024, 6, 1, 0, 0, 0, tzinfo=UTC)


# ---------------------------------------------------------------------------
# Fixture data helpers
# ---------------------------------------------------------------------------

_FIXTURES = json.loads((Path(__file__).parent / "db-fixtures.json").read_text())

_ETH_USD_PRICES = {
    datetime.fromisoformat(p["timestamp"]): Decimal(p["price"])
    for p in _FIXTURES["ethUsdPrices"]
}

# The USD columns are DOUBLE PRECISION, so each stored sum is rounded.
_USD_REL_TOLERANCE = 1e-12


def _eth_usd_price_at(ts: datetime) -> Decimal | None:
    """Return the fixture ETH/USD price of the minute of ``ts``, if any."""
    return _ETH_USD_PRICES.get(ts.replace(second=0, microsecond=0))


def _wei_to_usd(wei: int, price: Decimal | None) -> Decimal | None:
    return None if price is None else wei * price * Decimal("1e-18")


def _sum_usd(values: list[Decimal | None]) -> Decimal | None:
    """Add like SQL SUM: skip NULLs, and give NULL when all are NULL."""
    present = [v for v in values if v is not None]
    return sum(present) if present else None


def _assert_usd_equal(actual: float | None, expected: Decimal | None):
    if expected is None:
        assert actual is None
    else:
        assert actual == pytest.approx(float(expected), rel=_USD_REL_TOLERANCE)


def get_enriched_txs(
    start: datetime | None = None,
    end: datetime | None = None,
) -> list[dict]:
    """Return fixture transactions in [start, end).

    Excludes forked transactions, enriched with rollup/category and per-tx
    derived fee fields (mirroring the SQL CTE).
    """
    addr_rollup = {a["address"]: a["rollup"] for a in _FIXTURES["addresses"]}
    block_by_hash = {b["hash"]: b for b in _FIXTURES["blocks"]}
    forked = {(f["blockHash"], f["hash"]) for f in _FIXTURES["transactionForks"]}

    result = []
    for tx in _FIXTURES["txs"]:
        ts = datetime.fromisoformat(tx["blockTimestamp"])

        if start is not None and ts < start:
            continue
        if end is not None and ts >= end:
            continue
        if (tx["blockHash"], tx["hash"]) in forked:
            continue

        block = block_by_hash[tx["blockHash"]]
        blob_gas_price = block["blobGasPrice"]
        rollup = addr_rollup.get(tx["fromId"])
        eth_usd_price = _eth_usd_price_at(ts)

        result.append({
            **tx,
            "rollup": rollup,
            "category": "rollup" if rollup else "other",
            "blobGasPrice": blob_gas_price,
            "blockNumber": block["number"],
            "blockSlot": block["slot"],
            "blockEpoch": block.get("epoch"),
            # The database keeps the block timestamp with no time zone.
            "blockDatetime": ts.replace(tzinfo=None),
            "blob_base_fee": tx["blobGasUsed"] * blob_gas_price,
            "blob_max_fee": tx["blobGasUsed"] * tx["maxFeePerBlobGas"],
            "blob_as_calldata_fee": tx["blobAsCalldataGasUsed"] * tx["gasPrice"],
            "blob_as_calldata_max_fee": (
                tx["blobAsCalldataGasUsed"] * tx["maxFeePerBlobGas"]
            ),
            "blob_base_fee_usd": _wei_to_usd(
                tx["blobGasUsed"] * blob_gas_price, eth_usd_price,
            ),
            "blob_as_calldata_fee_usd": _wei_to_usd(
                tx["blobAsCalldataGasUsed"] * tx["gasPrice"], eth_usd_price,
            ),
            "blob_max_fee_usd": _wei_to_usd(
                tx["blobGasUsed"] * tx["maxFeePerBlobGas"], eth_usd_price,
            ),
        })

    return result


def get_enriched_blocks(
    start: datetime | None = None,
    end: datetime | None = None,
) -> list[dict]:
    """Return fixture blocks whose timestamp falls in [start, end)."""
    result = []
    for block in _FIXTURES["blocks"]:
        ts = datetime.fromisoformat(block["timestamp"])
        if start is not None and ts < start:
            continue
        if end is not None and ts >= end:
            continue
        result.append(block)
    return result


class PricePoint(NamedTuple):
    """A price (an ETH price or a blob gas price) and its timestamp."""

    timestamp: datetime
    price: Decimal | int


def get_eth_prices(
    start: datetime | None = None,
    end: datetime | None = None,
) -> list[PricePoint]:
    """Return the fixture ETH prices whose timestamp falls in [start, end).

    Each item has the price timestamp (without a time zone, as the database
    gives it) and the price.
    """
    result = []
    for price in _FIXTURES["ethUsdPrices"]:
        ts = datetime.fromisoformat(price["timestamp"])
        if start is not None and ts < start:
            continue
        if end is not None and ts >= end:
            continue
        result.append(PricePoint(ts.replace(tzinfo=None), Decimal(price["price"])))
    return result


def _earliest_at(
    points: list[PricePoint],
    pick: Callable[[list[Decimal | int]], Decimal | int],
) -> datetime:
    """Return the earliest timestamp of the points with the picked price.

    Give max to get the time of the maximum price, or min for the minimum.
    """
    picked = pick([point.price for point in points])
    return min(point.timestamp for point in points if point.price == picked)


def _block_price_points(blocks: list[dict]) -> list[PricePoint]:
    """Return the timestamp (without a time zone) and blob gas price of each block."""
    return [
        PricePoint(
            datetime.fromisoformat(b["timestamp"]).replace(tzinfo=None),
            b["blobGasPrice"],
        )
        for b in blocks
    ]


def get_enriched_blobs(txs_in_window: list[dict]) -> list[dict]:
    """Return fixture blob-tx pairs for the given transactions.

    Enriched with blob size fields and the block_number at the time of the tx
    (needed for the unique-blob calculation).
    """
    tx_map = {tx["hash"]: tx for tx in txs_in_window}
    blob_map = {b["versionedHash"]: b for b in _FIXTURES["blobs"]}

    result = []
    for bot in _FIXTURES["blobsOnTxs"]:
        tx = tx_map.get(bot["txHash"])
        if tx is None:
            continue
        blob = blob_map[bot["blobHash"]]
        result.append({
            **blob,
            "blockNumber": bot["blockNumber"],
            "category": tx["category"],
            "rollup": tx["rollup"],
        })

    return result


# Pre-computed fixture data for each partition window.
# All fixture data falls within the single hourly window, so the same
# transactions/blobs appear in every larger window.
_HOUR_TXS = get_enriched_txs(HOURLY_PERIOD_START, HOURLY_PERIOD_END)
_HOUR_BLOBS = get_enriched_blobs(_HOUR_TXS)
_HOUR_BLOCKS = get_enriched_blocks(HOURLY_PERIOD_START, HOURLY_PERIOD_END)
_DAILY_TXS = get_enriched_txs(DAILY_PERIOD_START, DAILY_PERIOD_END)
_DAILY_BLOBS = get_enriched_blobs(_DAILY_TXS)
_DAILY_BLOCKS = get_enriched_blocks(DAILY_PERIOD_START, DAILY_PERIOD_END)
_WEEKLY_TXS = get_enriched_txs(WEEKLY_PERIOD_START, WEEKLY_PERIOD_END)
_WEEKLY_BLOBS = get_enriched_blobs(_WEEKLY_TXS)
_WEEKLY_BLOCKS = get_enriched_blocks(WEEKLY_PERIOD_START, WEEKLY_PERIOD_END)
_MONTHLY_TXS = get_enriched_txs(MONTHLY_PERIOD_START, MONTHLY_PERIOD_END)
_MONTHLY_BLOBS = get_enriched_blobs(_MONTHLY_TXS)
_MONTHLY_BLOCKS = get_enriched_blocks(MONTHLY_PERIOD_START, MONTHLY_PERIOD_END)
_YEARLY_TXS = get_enriched_txs(YEARLY_PERIOD_START, YEARLY_PERIOD_END)
_YEARLY_BLOBS = get_enriched_blobs(_YEARLY_TXS)
_YEARLY_BLOCKS = get_enriched_blocks(YEARLY_PERIOD_START, YEARLY_PERIOD_END)
_ALL_TXS = get_enriched_txs()
_ALL_BLOBS = get_enriched_blobs(_ALL_TXS)
_ALL_BLOCKS = get_enriched_blocks()
_HOUR_ETH_PRICES = get_eth_prices(HOURLY_PERIOD_START, HOURLY_PERIOD_END)
_DAILY_ETH_PRICES = get_eth_prices(DAILY_PERIOD_START, DAILY_PERIOD_END)
_WEEKLY_ETH_PRICES = get_eth_prices(WEEKLY_PERIOD_START, WEEKLY_PERIOD_END)
_MONTHLY_ETH_PRICES = get_eth_prices(MONTHLY_PERIOD_START, MONTHLY_PERIOD_END)
_YEARLY_ETH_PRICES = get_eth_prices(YEARLY_PERIOD_START, YEARLY_PERIOD_END)
_ALL_ETH_PRICES = get_eth_prices()

_ADDR_MAP = {a["address"]: a for a in _FIXTURES["addresses"]}


# ---------------------------------------------------------------------------
# Helpers / fixtures
# ---------------------------------------------------------------------------


def _run_asset(
    postgres: PostgresResource,
    partition_key: str,
    asset: dg.AssetsDefinition,
):
    """Invoke the given asset and return the MaterializeResult."""
    ctx = dg.build_asset_context(partition_key=partition_key)
    return asset(context=ctx, postgres=postgres)


def _fixture_block_timestamps() -> list[datetime]:
    return [datetime.fromisoformat(b["timestamp"]) for b in _FIXTURES["blocks"]]


def _unique_hourly_partition_keys() -> list[str]:
    seen = set()
    keys = []
    for ts in _fixture_block_timestamps():
        key = ts.replace(minute=0, second=0, microsecond=0).strftime("%Y-%m-%dT%H:%M")
        if key not in seen:
            seen.add(key)
            keys.append(key)
    return keys


def _unique_daily_partition_keys() -> list[str]:
    seen = set()
    keys = []
    for ts in _fixture_block_timestamps():
        key = ts.strftime("%Y-%m-%d")
        if key not in seen:
            seen.add(key)
            keys.append(key)
    return keys


def _unique_monthly_partition_keys() -> list[str]:
    seen = set()
    keys = []
    for ts in _fixture_block_timestamps():
        key = ts.strftime("%Y-%m")
        if key not in seen:
            seen.add(key)
            keys.append(key)
    return keys


def _unique_yearly_partition_keys() -> list[str]:
    seen = set()
    keys = []
    for ts in _fixture_block_timestamps():
        key = ts.strftime("%Y")
        if key not in seen:
            seen.add(key)
            keys.append(key)
    return keys


def _seed_hourly(postgres: PostgresResource):
    for key in _unique_hourly_partition_keys():
        _run_asset(postgres, key, hourly_metrics)


def _seed_daily(postgres: PostgresResource):
    for key in _unique_daily_partition_keys():
        _run_asset(postgres, key, daily_metrics)


def _seed_monthly(postgres: PostgresResource):
    for key in _unique_monthly_partition_keys():
        _run_asset(postgres, key, monthly_metrics)


def _seed_yearly(postgres: PostgresResource):
    for key in _unique_yearly_partition_keys():
        _run_asset(postgres, key, yearly_metrics)


def _query_metrics_table(
    postgres: PostgresResource,
    table: str,
    period_start: datetime,
) -> dict:
    """Return rows for period_start from the given table keyed by (category, rollup)."""
    with postgres.get_connection() as conn:
        rows = conn.execute(
            text(f"SELECT * FROM {table} WHERE period_start = :ps"),  # noqa: S608
            {"ps": period_start},
        ).mappings().fetchall()
    return {(row["category"], row["rollup"]): dict(row) for row in rows}


def _query_all_time_metrics(postgres: PostgresResource) -> dict:
    """Return all rows from all_time_metrics keyed by (category, rollup)."""
    with postgres.get_connection() as conn:
        rows = conn.execute(
            text("SELECT * FROM all_time_metrics"),
        ).mappings().fetchall()
    return {(row["category"], row["rollup"]): dict(row) for row in rows}


def _delete_all_tables(conn):
    conn.execute(text("DELETE FROM hourly_metrics"))
    conn.execute(text("DELETE FROM daily_metrics"))
    conn.execute(text("DELETE FROM weekly_metrics"))
    conn.execute(text("DELETE FROM monthly_metrics"))
    conn.execute(text("DELETE FROM yearly_metrics"))
    conn.execute(text("DELETE FROM all_time_metrics"))


@pytest.fixture(scope="class")
def clean_metrics(postgres):
    """Wipe all metrics tables before (and after) each test class for isolation."""
    with postgres.get_connection() as conn:
        _delete_all_tables(conn)
        conn.commit()
    yield
    with postgres.get_connection() as conn:
        _delete_all_tables(conn)
        conn.commit()


# ---------------------------------------------------------------------------
# Abstract test mixins
# ---------------------------------------------------------------------------


class _BlobMetricsMixin:
    """Mixin providing blob-metric test cases.

    Subclasses must define:
        _table       (str)        — metrics table to query
        _period_start (datetime)  — period_start value to assert against
        _txs         (list[dict]) — enriched transactions in the window
        _blobs       (list[dict]) — enriched blobs in the window
        _seed_metrics(self, postgres) — runs all prerequisite + target assets
    """

    _txs: list[dict]
    _blobs: list[dict]
    _blocks: list[dict]
    _table: str
    _period_start: datetime

    def _seed_metrics(self, postgres):
        raise NotImplementedError

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_metrics):  # noqa: ARG002
        """Seed metrics once for the entire test class."""
        self._seed_metrics(postgres)

    def _result(self, postgres):
        return _query_metrics_table(postgres, self._table, self._period_start)

    def test_global_metrics_exists(self, postgres):
        assert (None, None) in self._result(postgres)

    def test_category_metrics_exists(self, postgres):
        categories_in_window = {tx["category"] for tx in self._txs}
        result = self._result(postgres)
        for category in categories_in_window:
            assert (category, None) in result

    def test_rollup_metrics_exists(self, postgres):
        rollups_in_window = {tx["rollup"].lower() for tx in self._txs if tx["rollup"]}
        result = self._result(postgres)
        for rollup in rollups_in_window:
            assert (None, rollup) in result

    def test_no_extra_rollup_metrics_created(self, postgres):
        # category=None rows: 1 global + 1 per distinct rollup in the window
        n_distinct_rollups = len({tx["rollup"] for tx in self._txs if tx["rollup"]})
        result = self._result(postgres)
        assert sum(1 for cat, _ in result if cat is None) == 1 + n_distinct_rollups

    def test_no_extra_category_metrics_created(self, postgres):
        # rollup=None rows: 1 global + 1 per distinct category present in the window
        n_distinct_categories = len({tx["category"] for tx in self._txs})
        result = self._result(postgres)
        assert sum(1 for _, roll in result if roll is None) == 1 + n_distinct_categories

    def test_no_metrics_created_for_other_periods(self, postgres):
        assert _query_metrics_table(postgres, self._table, DIFFERENT_PERIOD_START) == {}

    def test_total_blobs(self, postgres):
        expected = len(self._blobs)
        assert self._result(postgres)[(None, None)]["total_blobs"] == expected

    def test_total_unique_blobs(self, postgres):
        expected = sum(
            1 for b in self._blobs if b["firstBlockNumber"] == b["blockNumber"]
        )
        assert self._result(postgres)[(None, None)]["total_unique_blobs"] == expected

    def test_total_blob_size(self, postgres):
        expected = sum(b["size"] for b in self._blobs)
        assert self._result(postgres)[(None, None)]["total_blob_size"] == expected

    def test_total_blob_usage_size(self, postgres):
        expected = sum(b["usageSize"] for b in self._blobs)
        assert self._result(postgres)[(None, None)]["total_blob_usage_size"] == expected

    def test_avg_blob_usage_size(self, postgres):
        expected = sum(b["usageSize"] for b in self._blobs) / len(self._blobs)
        assert self._result(postgres)[(None, None)]["avg_blob_usage_size"] == expected


class _TxMetricsMixin:
    """Mixin providing tx-metric test cases.

    Subclasses must define:
        _table        (str)        — metrics table to query
        _period_start (datetime)   — period_start value to assert against
        _txs          (list[dict]) — enriched transactions in the window
        _seed_metrics(self, postgres) — runs all prerequisite + target assets
    """

    _txs: list[dict]
    _blocks: list[dict]
    _table: str
    _period_start: datetime

    def _seed_metrics(self, postgres):
        raise NotImplementedError

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_metrics):  # noqa: ARG002
        """Seed metrics once for the entire test class."""
        self._seed_metrics(postgres)

    def _result(self, postgres):
        return _query_metrics_table(postgres, self._table, self._period_start)

    def _txs_for(self, cat: str | None, rollup: str | None) -> list[dict]:
        """Return the transactions of the metrics row (cat, rollup)."""
        return [
            tx
            for tx in self._txs
            if (cat is None or tx["category"] == cat)
            and (rollup is None or (tx["rollup"] or "").lower() == rollup)
        ]

    def test_global_metrics_exists(self, postgres):
        assert (None, None) in self._result(postgres)

    def test_category_metrics_exists(self, postgres):
        categories_in_window = {tx["category"] for tx in self._txs}
        result = self._result(postgres)
        for category in categories_in_window:
            assert (category, None) in result

    def test_rollup_metrics_exists(self, postgres):
        rollups_in_window = {tx["rollup"].lower() for tx in self._txs if tx["rollup"]}
        result = self._result(postgres)
        for rollup in rollups_in_window:
            assert (None, rollup) in result

    def test_no_extra_rollup_metrics_created(self, postgres):
        n_distinct_rollups = len({tx["rollup"] for tx in self._txs if tx["rollup"]})
        result = self._result(postgres)
        assert sum(1 for cat, _ in result if cat is None) == 1 + n_distinct_rollups

    def test_no_extra_category_metrics_created(self, postgres):
        # rollup=None rows: 1 global + 1 per distinct category present in the window
        n_distinct_categories = len({tx["category"] for tx in self._txs})
        result = self._result(postgres)
        assert sum(1 for _, roll in result if roll is None) == 1 + n_distinct_categories

    def test_no_metrics_created_for_other_periods(self, postgres):
        assert _query_metrics_table(postgres, self._table, DIFFERENT_PERIOD_START) == {}

    def test_global_only_metrics_are_null_for_non_global_rows(self, postgres):
        global_only_fields = [
            "avg_blob_gas_price",
            "max_blob_gas_price",
            "min_blob_gas_price",
            "max_blob_gas_price_at",
            "min_blob_gas_price_at",
            "total_blob_gas_price",
            "total_blocks",
        ]
        for (cat, rollup), row in self._result(postgres).items():
            if (cat, rollup) != (None, None):
                for field in global_only_fields:
                    assert row[field] is None, (
                        f"{field} should be NULL for "
                        f"(category={cat!r}, rollup={rollup!r})"
                    )

    def test_total_transactions(self, postgres):
        expected = len(self._txs)
        assert self._result(postgres)[(None, None)]["total_transactions"] == expected

    def test_total_blocks(self, postgres):
        expected = len({tx["blockNumber"] for tx in self._txs})
        assert self._result(postgres)[(None, None)]["total_blocks"] == expected

    def test_avg_blob_gas_price(self, postgres):
        expected = sum(b["blobGasPrice"] for b in self._blocks) / len(self._blocks)
        assert self._result(postgres)[(None, None)]["avg_blob_gas_price"] == expected

    def test_total_blob_gas_price(self, postgres):
        expected = sum(b["blobGasPrice"] for b in self._blocks)
        assert self._result(postgres)[(None, None)]["total_blob_gas_price"] == expected

    def test_max_blob_gas_price(self, postgres):
        expected = max(b["blobGasPrice"] for b in self._blocks)
        assert self._result(postgres)[(None, None)]["max_blob_gas_price"] == expected

    def test_min_blob_gas_price(self, postgres):
        expected = min(b["blobGasPrice"] for b in self._blocks)
        assert self._result(postgres)[(None, None)]["min_blob_gas_price"] == expected

    def test_max_blob_gas_price_at(self, postgres):
        expected = _earliest_at(_block_price_points(self._blocks), max)
        assert (
            self._result(postgres)[(None, None)]["max_blob_gas_price_at"] == expected
        )

    def test_min_blob_gas_price_at(self, postgres):
        # Many fixture blocks have the minimum price. The query uses the earliest one.
        expected = _earliest_at(_block_price_points(self._blocks), min)
        assert (
            self._result(postgres)[(None, None)]["min_blob_gas_price_at"] == expected
        )

    def test_avg_blob_base_fee(self, postgres):
        expected = sum(tx["blob_base_fee"] for tx in self._txs) / len(self._txs)
        assert self._result(postgres)[(None, None)]["avg_blob_base_fee"] == expected

    def test_total_blob_base_fee(self, postgres):
        expected = sum(tx["blob_base_fee"] for tx in self._txs)
        assert self._result(postgres)[(None, None)]["total_blob_base_fee"] == expected

    def test_total_unique_senders(self, postgres):
        expected = len({
            tx["fromId"]
            for tx in self._txs
            if _ADDR_MAP.get(tx["fromId"], {}).get("firstBlockNumberAsSender")
            == tx["blockNumber"]
        })
        assert self._result(postgres)[(None, None)]["total_unique_senders"] == expected

    def test_total_unique_receivers(self, postgres):
        expected = len({
            tx["toId"]
            for tx in self._txs
            if _ADDR_MAP.get(tx["toId"], {}).get("firstBlockNumberAsReceiver")
            == tx["blockNumber"]
        })
        assert (
            self._result(postgres)[(None, None)]["total_unique_receivers"] == expected
        )

    def test_total_blob_gas_used(self, postgres):
        expected = sum(tx["blobGasUsed"] for tx in self._txs)
        assert self._result(postgres)[(None, None)]["total_blob_gas_used"] == expected

    def test_total_blob_as_calldata_gas_used(self, postgres):
        expected = sum(tx["blobAsCalldataGasUsed"] for tx in self._txs)
        assert (
            self._result(postgres)[(None, None)]["total_blob_as_calldata_gas_used"]
            == expected
        )

    def test_avg_blob_max_fee(self, postgres):
        expected = sum(tx["blob_max_fee"] for tx in self._txs) / len(self._txs)
        assert self._result(postgres)[(None, None)]["avg_blob_max_fee"] == expected

    def test_total_blob_max_fee(self, postgres):
        expected = sum(tx["blob_max_fee"] for tx in self._txs)
        assert self._result(postgres)[(None, None)]["total_blob_max_fee"] == expected

    def test_avg_blob_as_calldata_fee(self, postgres):
        expected = sum(tx["blob_as_calldata_fee"] for tx in self._txs) / len(self._txs)
        assert (
            self._result(postgres)[(None, None)]["avg_blob_as_calldata_fee"] == expected
        )

    def test_total_blob_as_calldata_fee(self, postgres):
        expected = sum(tx["blob_as_calldata_fee"] for tx in self._txs)
        assert (
            self._result(postgres)[(None, None)]["total_blob_as_calldata_fee"]
            == expected
        )

    def test_avg_blob_as_calldata_max_fee(self, postgres):
        expected = (
            sum(tx["blob_as_calldata_max_fee"] for tx in self._txs) / len(self._txs)
        )
        assert (
            self._result(postgres)[(None, None)]["avg_blob_as_calldata_max_fee"]
            == expected
        )

    def test_total_blob_as_calldata_max_fee(self, postgres):
        expected = sum(tx["blob_as_calldata_max_fee"] for tx in self._txs)
        assert (
            self._result(postgres)[(None, None)]["total_blob_as_calldata_max_fee"]
            == expected
        )

    def test_avg_max_blob_gas_fee(self, postgres):
        expected = sum(tx["maxFeePerBlobGas"] for tx in self._txs) / len(self._txs)
        assert self._result(postgres)[(None, None)]["avg_max_blob_gas_fee"] == expected

    def test_total_max_blob_gas_fee(self, postgres):
        expected = sum(tx["maxFeePerBlobGas"] for tx in self._txs)
        assert (
            self._result(postgres)[(None, None)]["total_max_blob_gas_fee"] == expected
        )

    @pytest.mark.parametrize(
        ("column", "tx_field"),
        [
            ("total_blob_base_fee_usd", "blob_base_fee_usd"),
            ("total_blob_as_calldata_fee_usd", "blob_as_calldata_fee_usd"),
            ("total_blob_max_fee_usd", "blob_max_fee_usd"),
        ],
    )
    def test_total_fees_usd(self, postgres, column, tx_field):
        result = self._result(postgres)
        for (cat, rollup), row in result.items():
            txs = self._txs_for(cat, rollup)
            _assert_usd_equal(row[column], _sum_usd([tx[tx_field] for tx in txs]))

    def test_total_usd_priced_transactions(self, postgres):
        result = self._result(postgres)
        for (cat, rollup), row in result.items():
            expected = sum(
                1
                for tx in self._txs_for(cat, rollup)
                if tx["blob_base_fee_usd"] is not None
            )
            assert row["total_usd_priced_transactions"] == expected

    @pytest.mark.parametrize(
        ("first_column", "last_column", "tx_field"),
        [
            ("first_block_number", "last_block_number", "blockNumber"),
            ("first_slot", "last_slot", "blockSlot"),
            ("first_epoch", "last_epoch", "blockEpoch"),
            ("first_block_timestamp", "last_block_timestamp", "blockDatetime"),
        ],
    )
    def test_block_range(self, postgres, first_column, last_column, tx_field):
        result = self._result(postgres)
        for (cat, rollup), row in result.items():
            # SQL MIN and MAX ignore NULL. A row with only NULL values gets NULL.
            values = [
                tx[tx_field]
                for tx in self._txs_for(cat, rollup)
                if tx[tx_field] is not None
            ]
            assert row[first_column] == (min(values) if values else None), (
                cat,
                rollup,
            )
            assert row[last_column] == (max(values) if values else None), (
                cat,
                rollup,
            )

    def test_row_block_range_is_inside_global_range(self, postgres):
        result = self._result(postgres)
        global_row = result[(None, None)]
        for row in result.values():
            assert row["first_block_number"] >= global_row["first_block_number"]
            assert row["last_block_number"] <= global_row["last_block_number"]


class _EthPriceMetricsMixin:
    """Mixin providing ETH price metric test cases.

    Subclasses must define:
        _table        (str)           — metrics table to query
        _period_start (datetime)      — period_start value to assert against
        _prices       (list[PricePoint]) — fixture ETH price
                      timestamps and prices in the window
        _seed_metrics(self, postgres) — runs all prerequisite + target assets
    """

    _prices: list[PricePoint]
    _table: str
    _period_start: datetime

    def _seed_metrics(self, postgres):
        raise NotImplementedError

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_metrics):  # noqa: ARG002
        """Seed metrics once for the entire test class."""
        self._seed_metrics(postgres)

    def _result(self, postgres):
        return _query_metrics_table(postgres, self._table, self._period_start)

    def _global_row(self, postgres):
        return self._result(postgres)[(None, None)]

    def test_window_has_eth_prices(self):
        assert self._prices, "the fixture data must have ETH prices in the window"

    def test_eth_price_metrics_are_null_for_non_global_rows(self, postgres):
        eth_price_fields = [
            "avg_eth_price",
            "max_eth_price",
            "min_eth_price",
            "max_eth_price_at",
            "min_eth_price_at",
            "total_eth_price",
            "total_eth_price_count",
        ]
        for (cat, rollup), row in self._result(postgres).items():
            if (cat, rollup) != (None, None):
                for field in eth_price_fields:
                    assert row[field] is None, (
                        f"{field} should be NULL for "
                        f"(category={cat!r}, rollup={rollup!r})"
                    )

    def _price_values(self) -> list[Decimal]:
        return [point.price for point in self._prices]

    def test_max_eth_price(self, postgres):
        expected = float(max(self._price_values()))
        assert self._global_row(postgres)["max_eth_price"] == pytest.approx(expected)

    def test_min_eth_price(self, postgres):
        expected = float(min(self._price_values()))
        assert self._global_row(postgres)["min_eth_price"] == pytest.approx(expected)

    def test_max_eth_price_at(self, postgres):
        expected = _earliest_at(self._prices, max)
        assert self._global_row(postgres)["max_eth_price_at"] == expected

    def test_min_eth_price_at(self, postgres):
        expected = _earliest_at(self._prices, min)
        assert self._global_row(postgres)["min_eth_price_at"] == expected

    def test_total_eth_price(self, postgres):
        expected = float(sum(self._price_values()))
        assert self._global_row(postgres)["total_eth_price"] == pytest.approx(expected)

    def test_total_eth_price_count(self, postgres):
        expected = len(self._prices)
        assert self._global_row(postgres)["total_eth_price_count"] == expected

    def test_avg_eth_price(self, postgres):
        expected = float(sum(self._price_values()) / len(self._prices))
        assert self._global_row(postgres)["avg_eth_price"] == pytest.approx(expected)


class _AllTimeBlobMetricsMixin(_BlobMetricsMixin):
    def _result(self, postgres):
        return _query_all_time_metrics(postgres)

    def test_no_metrics_created_for_other_periods(self, postgres):
        pass  # all_time_metrics has no period dimension


class _AllTimeTxMetricsMixin(_TxMetricsMixin):
    def _result(self, postgres):
        return _query_all_time_metrics(postgres)

    def test_no_metrics_created_for_other_periods(self, postgres):
        pass  # all_time_metrics has no period dimension


class _AllTimeEthPriceMetricsMixin(_EthPriceMetricsMixin):
    def _result(self, postgres):
        return _query_all_time_metrics(postgres)


# ---------------------------------------------------------------------------
# Hourly metric tests
# ---------------------------------------------------------------------------


@pytest.mark.integration
class TestHourlyBlobMetricsCalculation(_BlobMetricsMixin):
    _table = "hourly_metrics"
    _period_start = HOURLY_PERIOD_START
    _txs = _HOUR_TXS
    _blobs = _HOUR_BLOBS
    _blocks = _HOUR_BLOCKS

    def _seed_metrics(self, postgres):
        _run_asset(postgres, HOURLY_PARTITION_KEY, hourly_metrics)


@pytest.mark.integration
class TestHourlyTxMetricsCalculation(_TxMetricsMixin):
    _table = "hourly_metrics"
    _period_start = HOURLY_PERIOD_START
    _txs = _HOUR_TXS
    _blocks = _HOUR_BLOCKS

    def _seed_metrics(self, postgres):
        _run_asset(postgres, HOURLY_PARTITION_KEY, hourly_metrics)


@pytest.mark.integration
class TestHourlyEthPriceMetricsCalculation(_EthPriceMetricsMixin):
    _table = "hourly_metrics"
    _period_start = HOURLY_PERIOD_START
    _prices = _HOUR_ETH_PRICES

    def _seed_metrics(self, postgres):
        _run_asset(postgres, HOURLY_PARTITION_KEY, hourly_metrics)


# ---------------------------------------------------------------------------
# Daily metric tests
# ---------------------------------------------------------------------------


@pytest.mark.integration
class TestDailyBlobMetricsCalculation(_BlobMetricsMixin):
    _table = "daily_metrics"
    _period_start = DAILY_PERIOD_START
    _txs = _DAILY_TXS
    _blobs = _DAILY_BLOBS
    _blocks = _DAILY_BLOCKS

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _run_asset(postgres, DAILY_PARTITION_KEY, daily_metrics)


@pytest.mark.integration
class TestDailyTxMetricsCalculation(_TxMetricsMixin):
    _table = "daily_metrics"
    _period_start = DAILY_PERIOD_START
    _txs = _DAILY_TXS
    _blocks = _DAILY_BLOCKS

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _run_asset(postgres, DAILY_PARTITION_KEY, daily_metrics)


@pytest.mark.integration
class TestDailyEthPriceMetricsCalculation(_EthPriceMetricsMixin):
    _table = "daily_metrics"
    _period_start = DAILY_PERIOD_START
    _prices = _DAILY_ETH_PRICES

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _run_asset(postgres, DAILY_PARTITION_KEY, daily_metrics)


# ---------------------------------------------------------------------------
# Weekly metric tests
# ---------------------------------------------------------------------------


@pytest.mark.integration
class TestWeeklyBlobMetricsCalculation(_BlobMetricsMixin):
    _table = "weekly_metrics"
    _period_start = WEEKLY_PERIOD_START
    _txs = _WEEKLY_TXS
    _blobs = _WEEKLY_BLOBS
    _blocks = _WEEKLY_BLOCKS

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _run_asset(postgres, WEEKLY_PARTITION_KEY, weekly_metrics)


@pytest.mark.integration
class TestWeeklyTxMetricsCalculation(_TxMetricsMixin):
    _table = "weekly_metrics"
    _period_start = WEEKLY_PERIOD_START
    _txs = _WEEKLY_TXS
    _blocks = _WEEKLY_BLOCKS

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _run_asset(postgres, WEEKLY_PARTITION_KEY, weekly_metrics)


@pytest.mark.integration
class TestWeeklyEthPriceMetricsCalculation(_EthPriceMetricsMixin):
    _table = "weekly_metrics"
    _period_start = WEEKLY_PERIOD_START
    _prices = _WEEKLY_ETH_PRICES

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _run_asset(postgres, WEEKLY_PARTITION_KEY, weekly_metrics)


# ---------------------------------------------------------------------------
# Monthly metric tests
# ---------------------------------------------------------------------------


@pytest.mark.integration
class TestMonthlyBlobMetricsCalculation(_BlobMetricsMixin):
    _table = "monthly_metrics"
    _period_start = MONTHLY_PERIOD_START
    _txs = _MONTHLY_TXS
    _blobs = _MONTHLY_BLOBS
    _blocks = _MONTHLY_BLOCKS

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _run_asset(postgres, MONTHLY_PARTITION_KEY, monthly_metrics)


@pytest.mark.integration
class TestMonthlyTxMetricsCalculation(_TxMetricsMixin):
    _table = "monthly_metrics"
    _period_start = MONTHLY_PERIOD_START
    _txs = _MONTHLY_TXS
    _blocks = _MONTHLY_BLOCKS

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _run_asset(postgres, MONTHLY_PARTITION_KEY, monthly_metrics)


@pytest.mark.integration
class TestMonthlyEthPriceMetricsCalculation(_EthPriceMetricsMixin):
    _table = "monthly_metrics"
    _period_start = MONTHLY_PERIOD_START
    _prices = _MONTHLY_ETH_PRICES

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _run_asset(postgres, MONTHLY_PARTITION_KEY, monthly_metrics)


# ---------------------------------------------------------------------------
# Yearly metric tests
# ---------------------------------------------------------------------------


@pytest.mark.integration
class TestYearlyBlobMetricsCalculation(_BlobMetricsMixin):
    _table = "yearly_metrics"
    _period_start = YEARLY_PERIOD_START
    _txs = _YEARLY_TXS
    _blobs = _YEARLY_BLOBS
    _blocks = _YEARLY_BLOCKS

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _seed_monthly(postgres)
        _run_asset(postgres, YEARLY_PARTITION_KEY, yearly_metrics)


@pytest.mark.integration
class TestYearlyTxMetricsCalculation(_TxMetricsMixin):
    _table = "yearly_metrics"
    _period_start = YEARLY_PERIOD_START
    _txs = _YEARLY_TXS
    _blocks = _YEARLY_BLOCKS

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _seed_monthly(postgres)
        _run_asset(postgres, YEARLY_PARTITION_KEY, yearly_metrics)


@pytest.mark.integration
class TestYearlyEthPriceMetricsCalculation(_EthPriceMetricsMixin):
    _table = "yearly_metrics"
    _period_start = YEARLY_PERIOD_START
    _prices = _YEARLY_ETH_PRICES

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _seed_monthly(postgres)
        _run_asset(postgres, YEARLY_PARTITION_KEY, yearly_metrics)


# ---------------------------------------------------------------------------
# All-time metric tests
# ---------------------------------------------------------------------------


@pytest.mark.integration
class TestAllTimeBlobMetricsCalculation(_AllTimeBlobMetricsMixin):
    _table = "all_time_metrics"
    _txs = _ALL_TXS
    _blobs = _ALL_BLOBS
    _blocks = _ALL_BLOCKS

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _seed_monthly(postgres)
        _seed_yearly(postgres)
        all_time_metrics(postgres=postgres)


@pytest.mark.integration
class TestAllTimeTxMetricsCalculation(_AllTimeTxMetricsMixin):
    _table = "all_time_metrics"
    _txs = _ALL_TXS
    _blobs = _ALL_BLOBS
    _blocks = _ALL_BLOCKS

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _seed_monthly(postgres)
        _seed_yearly(postgres)
        all_time_metrics(postgres=postgres)


@pytest.mark.integration
class TestAllTimeEthPriceMetricsCalculation(_AllTimeEthPriceMetricsMixin):
    _table = "all_time_metrics"
    _prices = _ALL_ETH_PRICES

    def _seed_metrics(self, postgres):
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _seed_monthly(postgres)
        _seed_yearly(postgres)
        all_time_metrics(postgres=postgres)


# ---------------------------------------------------------------------------
# Time of the maximum and minimum values in the rollups
# ---------------------------------------------------------------------------


def _naive_utc(*args: int) -> datetime:
    """Return a UTC time without a time zone, as the database gives it."""
    return datetime(*args, tzinfo=UTC).replace(tzinfo=None)


# Prices added to the fixtures in 2 hours of 2025-02-01 that have no blocks.
# Thus, the global hourly rows of these hours have ETH prices, but a NULL blob
# gas price. Each price is equal to a fixture maximum or minimum price:
# - 3350.25 is the all-time maximum (2024-12-31T23:30).
# - 2300.5 is the all-time minimum (2024-01-01T00:00).
# Each price occurs in the 2 hours. Thus, the daily SQL and the all-time SQL
# must choose the earliest of many source rows with the same value.
_ETH_ONLY_PRICES = [
    PricePoint(_naive_utc(2025, 2, 1, 4, 0), Decimal("2300.5")),
    PricePoint(_naive_utc(2025, 2, 1, 4, 30), Decimal("3350.25")),
    PricePoint(_naive_utc(2025, 2, 1, 13, 0), Decimal("3350.25")),
    PricePoint(_naive_utc(2025, 2, 1, 13, 30), Decimal("2300.5")),
]
_ETH_ONLY_HOURLY_PARTITION_KEYS = ["2025-02-01T04:00", "2025-02-01T13:00"]


@pytest.fixture(scope="class")
def eth_only_prices(postgres):
    """Add _ETH_ONLY_PRICES to eth_usd_price for a test class, then remove them."""
    with postgres.get_connection() as conn:
        for point in _ETH_ONLY_PRICES:
            conn.execute(
                text(
                    "INSERT INTO eth_usd_price (timestamp, price) "
                    "VALUES (:ts, :price)",
                ),
                {"ts": point.timestamp, "price": point.price},
            )
        conn.commit()

    yield

    with postgres.get_connection() as conn:
        conn.execute(
            text("DELETE FROM eth_usd_price WHERE timestamp = ANY(:ts)"),
            {"ts": [point.timestamp for point in _ETH_ONLY_PRICES]},
        )
        conn.commit()


@pytest.mark.integration
class TestExtremeTimesInRollups:
    """The rollups take the time of the earliest source row with the value."""

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_metrics, eth_only_prices):  # noqa: ARG002
        for key in _ETH_ONLY_HOURLY_PARTITION_KEYS:
            _run_asset(postgres, key, hourly_metrics)
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _seed_monthly(postgres)
        _seed_yearly(postgres)
        all_time_metrics(postgres=postgres)

    def _daily_row(self, postgres):
        return _query_metrics_table(postgres, "daily_metrics", DAILY_PERIOD_START)[
            (None, None)
        ]

    def _all_time_row(self, postgres):
        return _query_all_time_metrics(postgres)[(None, None)]

    def test_eth_only_hour_has_null_blob_gas_price(self, postgres):
        start = datetime(2025, 2, 1, 4, 0, tzinfo=UTC)
        row = _query_metrics_table(postgres, "hourly_metrics", start)[(None, None)]
        assert row["max_blob_gas_price"] is None
        assert row["max_eth_price"] == pytest.approx(3350.25)

    def test_daily_max_blob_gas_price_at_skips_eth_only_hours(self, postgres):
        row = self._daily_row(postgres)
        assert row["max_blob_gas_price"] == 560
        assert row["max_blob_gas_price_at"] == _naive_utc(2025, 2, 1, 12, 5)

    def test_daily_min_blob_gas_price_at_skips_eth_only_hours(self, postgres):
        row = self._daily_row(postgres)
        assert row["min_blob_gas_price"] == 150
        assert row["min_blob_gas_price_at"] == _naive_utc(2025, 2, 1, 23, 59, 59)

    def test_daily_max_eth_price_at_is_earliest_hour(self, postgres):
        row = self._daily_row(postgres)
        assert row["max_eth_price"] == pytest.approx(3350.25)
        assert row["max_eth_price_at"] == _naive_utc(2025, 2, 1, 4, 30)

    def test_daily_min_eth_price_at_is_earliest_hour(self, postgres):
        row = self._daily_row(postgres)
        assert row["min_eth_price"] == pytest.approx(2300.5)
        assert row["min_eth_price_at"] == _naive_utc(2025, 2, 1, 4, 0)

    def test_all_time_max_eth_price_at_is_earliest_period(self, postgres):
        # The fixture price in 2024 is earlier than the added prices.
        row = self._all_time_row(postgres)
        assert row["max_eth_price"] == pytest.approx(3350.25)
        assert row["max_eth_price_at"] == _naive_utc(2024, 12, 31, 23, 30)

    def test_all_time_min_eth_price_at_is_earliest_period(self, postgres):
        # The fixture price in 2024 is earlier than the added prices.
        row = self._all_time_row(postgres)
        assert row["min_eth_price"] == pytest.approx(2300.5)
        assert row["min_eth_price_at"] == _naive_utc(2024, 1, 1, 0, 0)


@pytest.mark.integration
class TestUnknownTimeBeforeBackfill:
    """A source row with a value but no time gives NULL on a tie.

    Before the backfill, the rows that Dagster aggregated before the time
    columns were added have a value but no time. Such a row can be earlier
    than the other rows with the same value. Thus, the rollup gives NULL,
    not a time that can be wrong.
    """

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_metrics, eth_only_prices):  # noqa: ARG002
        for key in [*_ETH_ONLY_HOURLY_PARTITION_KEYS, *_unique_hourly_partition_keys()]:
            _run_asset(postgres, key, hourly_metrics)

        # The 04:00 hour has the daily maximum ETH price, the same as the 13:00
        # hour. Remove its time, as in a row from before the time columns.
        with postgres.get_connection() as conn:
            conn.execute(
                text(
                    "UPDATE hourly_metrics SET max_eth_price_at = NULL "
                    "WHERE period_start = :ps "
                    "AND category IS NULL AND rollup IS NULL",
                ),
                {"ps": _naive_utc(2025, 2, 1, 4, 0)},
            )
            conn.commit()

        _run_asset(postgres, DAILY_PARTITION_KEY, daily_metrics)

    def _daily_row(self, postgres):
        return _query_metrics_table(postgres, "daily_metrics", DAILY_PERIOD_START)[
            (None, None)
        ]

    def test_max_eth_price_at_is_null_on_a_tie_with_an_unknown_time(self, postgres):
        row = self._daily_row(postgres)
        assert row["max_eth_price"] == pytest.approx(3350.25)
        assert row["max_eth_price_at"] is None

    def test_min_eth_price_at_is_kept_when_its_time_is_known(self, postgres):
        row = self._daily_row(postgres)
        assert row["min_eth_price_at"] == _naive_utc(2025, 2, 1, 4, 0)


# ---------------------------------------------------------------------------
# USD fee tests
# ---------------------------------------------------------------------------

# The transaction of this hour is at 23:59:59. The fixtures have an ETH/USD
# price at 23:30, in the same hour, but no price for 23:59. Thus, its USD fees
# are NULL.
_NO_PRICE_PARTITION_KEY = "2024-12-31T23:00"
_NO_PRICE_PERIOD_START = datetime(2024, 12, 31, 23, 0, 0, tzinfo=UTC)
_USD_COLUMNS = (
    "total_blob_base_fee_usd",
    "total_blob_as_calldata_fee_usd",
    "total_blob_max_fee_usd",
)


@pytest.mark.integration
class TestUsdFeesWithoutPrice:
    """The USD fees are NULL, not 0, when no ETH/USD price is available."""

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_metrics):  # noqa: ARG002
        _run_asset(postgres, _NO_PRICE_PARTITION_KEY, hourly_metrics)

    def test_usd_fees_are_null(self, postgres):
        result = _query_metrics_table(
            postgres, "hourly_metrics", _NO_PRICE_PERIOD_START,
        )
        assert result
        for row in result.values():
            assert row["total_blob_base_fee"] > 0
            for column in _USD_COLUMNS:
                assert row[column] is None
            assert row["total_usd_priced_transactions"] == 0


# ---------------------------------------------------------------------------
# Reorg re-aggregation tests
# ---------------------------------------------------------------------------

# BASE has a single transaction in the hourly window and none elsewhere on
# that day, so forking it leaves no BASE data in the hour or the day.
_REORGED_ROLLUP = "BASE"
_REORGED_TX = next(tx for tx in _HOUR_TXS if tx["rollup"] == _REORGED_ROLLUP)
_REORG_DAILY_PARTITION_KEY = HOURLY_PERIOD_START.strftime("%Y-%m-%d")
_REORG_DAILY_PERIOD_START = HOURLY_PERIOD_START.replace(hour=0)
_REORG_MONTHLY_PARTITION_KEY = HOURLY_PERIOD_START.strftime("%Y-%m")
_REORG_YEARLY_PARTITION_KEY = HOURLY_PERIOD_START.strftime("%Y")


def _set_tx_forked(postgres: PostgresResource, tx: dict, *, forked: bool):
    params = {"block_hash": tx["blockHash"], "hash": tx["hash"]}
    with postgres.get_connection() as conn:
        if forked:
            conn.execute(
                text(
                    "INSERT INTO transaction_fork (block_hash, hash) "
                    "VALUES (:block_hash, :hash)",
                ),
                params,
            )
        else:
            conn.execute(
                text(
                    "DELETE FROM transaction_fork "
                    "WHERE block_hash = :block_hash AND hash = :hash",
                ),
                params,
            )
        conn.commit()


@pytest.mark.integration
class TestReorgReaggregation:
    """Re-aggregating a window after a reorg must drop groups left without data."""

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_metrics):  # noqa: ARG002
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _seed_monthly(postgres)
        _seed_yearly(postgres)
        all_time_metrics(postgres=postgres)
        self.__class__.all_time_before = _query_all_time_metrics(postgres)

        # Re-run the whole chain for the reorged window, as the catch-up
        # schedule and eager automation would.
        _set_tx_forked(postgres, _REORGED_TX, forked=True)
        try:
            _run_asset(postgres, HOURLY_PARTITION_KEY, hourly_metrics)
            _run_asset(postgres, _REORG_DAILY_PARTITION_KEY, daily_metrics)
            _run_asset(postgres, _REORG_MONTHLY_PARTITION_KEY, monthly_metrics)
            _run_asset(postgres, _REORG_YEARLY_PARTITION_KEY, yearly_metrics)
            all_time_metrics(postgres=postgres)
            yield
        finally:
            _set_tx_forked(postgres, _REORGED_TX, forked=False)

    def test_reorged_rollup_removed_from_hourly(self, postgres):
        result = _query_metrics_table(postgres, "hourly_metrics", HOURLY_PERIOD_START)
        assert (None, _REORGED_ROLLUP.lower()) not in result

    def test_reorged_rollup_removed_from_daily(self, postgres):
        result = _query_metrics_table(
            postgres, "daily_metrics", _REORG_DAILY_PERIOD_START,
        )
        assert (None, _REORGED_ROLLUP.lower()) not in result

    def test_hourly_global_transactions_exclude_reorged_tx(self, postgres):
        result = _query_metrics_table(postgres, "hourly_metrics", HOURLY_PERIOD_START)
        assert result[(None, None)]["total_transactions"] == len(_HOUR_TXS) - 1

    def test_all_time_rollup_transactions_exclude_reorged_tx(self, postgres):
        key = (None, _REORGED_ROLLUP.lower())
        before = self.all_time_before[key]["total_transactions"]
        after = _query_all_time_metrics(postgres)[key]["total_transactions"]
        assert after == before - 1


# The asset, partition key, period start and seed functions of each period.
_UPDATED_AT_CASES = {
    "hourly": (hourly_metrics, HOURLY_PARTITION_KEY, HOURLY_PERIOD_START, []),
    "daily": (daily_metrics, DAILY_PARTITION_KEY, DAILY_PERIOD_START, [_seed_hourly]),
    "weekly": (
        weekly_metrics,
        WEEKLY_PARTITION_KEY,
        WEEKLY_PERIOD_START,
        [_seed_hourly, _seed_daily],
    ),
    "monthly": (
        monthly_metrics,
        MONTHLY_PARTITION_KEY,
        MONTHLY_PERIOD_START,
        [_seed_hourly, _seed_daily],
    ),
    "yearly": (
        yearly_metrics,
        YEARLY_PARTITION_KEY,
        YEARLY_PERIOD_START,
        [_seed_hourly, _seed_daily, _seed_monthly],
    ),
}


@pytest.mark.integration
@pytest.mark.usefixtures("clean_metrics")
class TestUpdatedAt:
    """A new aggregation of a period sets the update time of its rows."""

    @pytest.mark.parametrize("period", list(_UPDATED_AT_CASES))
    def test_reaggregation_updates_updated_at(self, postgres, period):
        asset, partition_key, period_start, seeds = _UPDATED_AT_CASES[period]
        table = f"{period}_metrics"
        for seed in seeds:
            seed(postgres)
        _run_asset(postgres, partition_key, asset)
        before = _query_metrics_table(postgres, table, period_start)

        _run_asset(postgres, partition_key, asset)
        after = _query_metrics_table(postgres, table, period_start)

        assert before
        assert after.keys() == before.keys()
        for key, row in after.items():
            assert row["updated_at"] > before[key]["updated_at"]

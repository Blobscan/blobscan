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

from analytics.defs import assets as assets_module
from analytics.defs.assets import (
    all_time_metrics,
    daily_metrics,
    hourly_metrics,
    monthly_metrics,
    weekly_metrics,
    yearly_metrics,
)
from analytics.defs.checks import BLOB_USAGE_COLUMNS
from analytics.defs.helpers import (
    CHAIN_FORKS,
    GAS_PER_BLOB,
    ChainFork,
    ChainForks,
    build_tx_hourly_sql,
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


def _execution_fees(tx: dict, block: dict) -> tuple[int | None, int | None]:
    """Return the execution base fee and the priority fee of ``tx``.

    Both are None when the transaction or its block has no execution fee
    data, as in the SQL CTE.
    """
    gas_used = tx.get("gasUsed")
    effective_gas_price = tx.get("effectiveGasPrice")
    base_fee_per_gas = block.get("baseFeePerGas")
    if gas_used is None or effective_gas_price is None or base_fee_per_gas is None:
        return None, None
    return (
        gas_used * base_fee_per_gas,
        gas_used * (effective_gas_price - base_fee_per_gas),
    )


def _sum_if_complete(values: list[int | None]) -> int | None:
    """Add like the execution fee SQL: None when one or more values are None."""
    return None if any(v is None for v in values) else sum(values)


def _sum_usd_if_complete(
    fees: list[int | None], values: list[Decimal | None],
) -> Decimal | None:
    """Add the USD values like SQL SUM, but None when one fee is None."""
    return None if any(f is None for f in fees) else _sum_usd(values)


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
        execution_base_fee, priority_fee = _execution_fees(tx, block)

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
            "execution_base_fee": execution_base_fee,
            "priority_fee": priority_fee,
            "execution_base_fee_usd": (
                None
                if execution_base_fee is None
                else _wei_to_usd(execution_base_fee, eth_usd_price)
            ),
            "priority_fee_usd": (
                None
                if priority_fee is None
                else _wei_to_usd(priority_fee, eth_usd_price)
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


def _usage_column(usage_size: int, size: int) -> str:
    """Return the usage size distribution column of a blob."""
    ratio = Decimal(usage_size) / Decimal(size)
    if ratio < Decimal("0.25"):
        return "total_blobs_usage_0_25"
    if ratio < Decimal("0.5"):
        return "total_blobs_usage_25_50"
    if ratio < Decimal("0.75"):
        return "total_blobs_usage_50_75"
    return "total_blobs_usage_75_100"


# A made-up block number for each boundary time: one block each 13 seconds.
# A slot is 12 seconds, so an hour has fewer blocks than slots, as when some
# slots are missed. The capacity then shows that a missed slot is not counted.
_BLOCK_NUMBER_ORIGIN = datetime(2020, 1, 1, tzinfo=UTC)
_SECONDS_PER_BLOCK = 13


def _block_number_before(moment: datetime) -> int:
    """Return the made-up number of the last block before a boundary time."""
    return int((moment - _BLOCK_NUMBER_ORIGIN).total_seconds()) // _SECONDS_PER_BLOCK


def _fork_parts(hour: datetime) -> list[tuple[datetime, datetime, object]]:
    """Return the parts of an hour that have one fork: start, end and fork."""
    chain = CHAIN_FORKS[1]
    hour = hour.replace(tzinfo=UTC)
    hour_end = hour + timedelta(hours=1)
    ends = [f.activation_date for f in chain.forks[1:]] + [None]
    parts = []
    for fork, fork_end in zip(chain.forks, ends, strict=True):
        start = max(hour, fork.activation_date)
        end = hour_end if fork_end is None else min(hour_end, fork_end)
        if end > start:
            parts.append((start, end, fork))
    return parts


def _hour_boundary_times(hour: datetime) -> set[datetime]:
    """Return the boundary times that the capacity of an hour needs."""
    times = {hour.replace(tzinfo=UTC), hour.replace(tzinfo=UTC) + timedelta(hours=1)}
    for start, end, _ in _fork_parts(hour):
        times |= {start, end}
    return times


def _hour_blob_capacity(hour: datetime) -> tuple[int, int]:
    """Return the blob gas limit and target of an hour on mainnet.

    Each part of the hour that has one fork gets its blocks from the made-up
    block numbers of its boundaries.
    """
    limit = target = 0
    for start, end, fork in _fork_parts(hour):
        blocks = _block_number_before(end) - _block_number_before(start)
        limit += blocks * fork.max_blobs_per_block * GAS_PER_BLOB
        target += blocks * fork.target_blobs_per_block * GAS_PER_BLOB
    return limit, target


def _hour_chain_blocks(hour: datetime) -> int:
    """Return the number of blocks of an hour on mainnet, with or without blobs.

    The same as the capacity, only the parts of the hour that have a fork are
    counted. An hour before the first fork has no blocks.
    """
    return sum(
        _block_number_before(end) - _block_number_before(start)
        for start, end, _ in _fork_parts(hour)
    )


_INSERT_BOUNDARY_SQL = (
    "INSERT INTO block_time_boundary (boundary_time, block_number, "
    "block_hash, block_timestamp) VALUES (:boundary_time, "
    ":block_number, :block_hash, :block_timestamp)"
)


def _write_boundaries(
    postgres: PostgresResource,
    block_numbers: dict[datetime, int],
    on_conflict: str,
):
    """Write a block time boundary at each time, with the given block number."""
    rows = [
        {
            "boundary_time": t.astimezone(UTC).replace(tzinfo=None),
            "block_number": number,
            "block_hash": f"0x{number:064x}",
            "block_timestamp": (t - timedelta(seconds=12))
            .astimezone(UTC)
            .replace(tzinfo=None),
        }
        for t, number in sorted(block_numbers.items())
    ]
    # on_conflict is a constant of the callers, not an input.
    sql = f"{_INSERT_BOUNDARY_SQL} {on_conflict}"
    with postgres.get_connection() as conn:
        conn.execute(text(sql), rows)
        conn.commit()


def _insert_boundaries(postgres: PostgresResource, times: set[datetime]):
    """Insert a block time boundary at each time, as the indexer would."""
    _write_boundaries(
        postgres,
        {t: _block_number_before(t) for t in times},
        "ON CONFLICT DO NOTHING",
    )


def _set_boundary(postgres: PostgresResource, time: datetime, block_number: int):
    """Insert or change the boundary at a time, with the given block number."""
    _write_boundaries(
        postgres,
        {time: block_number},
        "ON CONFLICT (boundary_time) DO UPDATE SET "
        "block_number = EXCLUDED.block_number",
    )


def _delete_boundaries(postgres: PostgresResource, times: set[datetime]):
    with postgres.get_connection() as conn:
        conn.execute(
            text("DELETE FROM block_time_boundary WHERE boundary_time = ANY(:times)"),
            {"times": [t.astimezone(UTC).replace(tzinfo=None) for t in times]},
        )
        conn.commit()


def _blob_capacity(txs: list[dict]) -> tuple[int, int]:
    """Return the blob gas limit and target of the hours that have transactions."""
    hours = {
        tx["blockDatetime"].replace(minute=0, second=0, microsecond=0) for tx in txs
    }
    capacities = [_hour_blob_capacity(hour) for hour in hours]
    return sum(c[0] for c in capacities), sum(c[1] for c in capacities)


def _chain_blocks(txs: list[dict]) -> int:
    """Return the number of blocks of the hours that have transactions."""
    hours = {
        tx["blockDatetime"].replace(minute=0, second=0, microsecond=0) for tx in txs
    }
    return sum(_hour_chain_blocks(hour) for hour in hours)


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


def _hour_row(postgres: PostgresResource, hour: datetime) -> dict:
    """Aggregate one hour and return its global row."""
    _run_asset(postgres, hour.strftime("%Y-%m-%dT%H:%M"), hourly_metrics)
    return _query_metrics_table(postgres, "hourly_metrics", hour)[(None, None)]


def _use_fork_at(
    monkeypatch: pytest.MonkeyPatch,
    activation: datetime,
    max_blobs: int,
    target_blobs: int,
):
    """Add a mainnet fork at the activation time, for the hourly SQL.

    The hourly SQL is made one time, when the module is imported. Thus the
    test makes it again from the changed forks.
    """
    monkeypatch.setitem(
        CHAIN_FORKS, 1, _with_fork_at(activation, max_blobs, target_blobs),
    )
    monkeypatch.setattr(
        assets_module, "AGGREGATE_TX_HOURLY_SQL", build_tx_hourly_sql(1),
    )


def _with_fork_at(activation: datetime, max_blobs: int, target_blobs: int):
    """Return the mainnet forks with one more fork at the activation time."""
    chain = CHAIN_FORKS[1]
    fork = ChainFork(
        fork="test",
        activation_slot=0,
        activation_date=activation,
        max_blobs_per_block=max_blobs,
        target_blobs_per_block=target_blobs,
    )
    forks = sorted([*chain.forks, fork], key=lambda f: f.activation_date)
    return ChainForks(name=chain.name, forks=tuple(forks))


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


# The boundary times of the hours of the fixture blocks.
_FIXTURE_BOUNDARY_TIMES = set().union(
    *(
        _hour_boundary_times(ts.replace(minute=0, second=0, microsecond=0))
        for ts in _fixture_block_timestamps()
    ),
)


@pytest.fixture(scope="module", autouse=True)
def fixture_boundaries(postgres):
    """Give the hours of the fixture blocks their block time boundaries."""
    _insert_boundaries(postgres, _FIXTURE_BOUNDARY_TIMES)
    yield
    _delete_boundaries(postgres, _FIXTURE_BOUNDARY_TIMES)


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

    def _blobs_for(self, cat: str | None, rollup: str | None) -> list[dict]:
        """Return the blobs of the metrics row (cat, rollup)."""
        return [
            b
            for b in self._blobs
            if (cat is None or b["category"] == cat)
            and (rollup is None or (b["rollup"] or "").lower() == rollup)
        ]

    def test_blob_usage_distribution(self, postgres):
        for (cat, rollup), row in self._result(postgres).items():
            expected = dict.fromkeys(BLOB_USAGE_COLUMNS, 0)
            for blob in self._blobs_for(cat, rollup):
                expected[_usage_column(blob["usageSize"], blob["size"])] += 1
            actual = {column: row[column] for column in BLOB_USAGE_COLUMNS}
            assert actual == expected, (cat, rollup)

    def test_blob_usage_distribution_adds_up_to_total_blobs(self, postgres):
        for row in self._result(postgres).values():
            assert sum(row[c] for c in BLOB_USAGE_COLUMNS) == row["total_blobs"]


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
            "total_blob_gas_limit",
            "total_blob_gas_target",
            "total_chain_blocks",
            "blob_space_utilization",
            "blob_space_target_utilization",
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

    @pytest.mark.parametrize(
        ("column", "tx_field"),
        [
            ("total_execution_base_fee", "execution_base_fee"),
            ("total_priority_fee", "priority_fee"),
        ],
    )
    def test_total_execution_fees(self, postgres, column, tx_field):
        result = self._result(postgres)
        for (cat, rollup), row in result.items():
            txs = self._txs_for(cat, rollup)
            expected = _sum_if_complete([tx[tx_field] for tx in txs])
            assert row[column] == expected, (cat, rollup)

    @pytest.mark.parametrize(
        ("column", "fee_field", "usd_field"),
        [
            (
                "total_execution_base_fee_usd",
                "execution_base_fee",
                "execution_base_fee_usd",
            ),
            ("total_priority_fee_usd", "priority_fee", "priority_fee_usd"),
        ],
    )
    def test_total_execution_fees_usd(self, postgres, column, fee_field, usd_field):
        result = self._result(postgres)
        for (cat, rollup), row in result.items():
            txs = self._txs_for(cat, rollup)
            expected = _sum_usd_if_complete(
                [tx[fee_field] for tx in txs], [tx[usd_field] for tx in txs],
            )
            _assert_usd_equal(row[column], expected)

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

    def test_total_blob_gas_limit_and_target(self, postgres):
        expected_limit, expected_target = _blob_capacity(self._txs)
        row = self._result(postgres)[(None, None)]
        assert row["total_blob_gas_limit"] == expected_limit
        assert row["total_blob_gas_target"] == expected_target

    def test_total_chain_blocks(self, postgres):
        row = self._result(postgres)[(None, None)]
        assert row["total_chain_blocks"] == _chain_blocks(self._txs)
        # It counts all the blocks, not only the blocks with blobs.
        assert row["total_chain_blocks"] > row["total_blocks"]

    def test_blob_space_utilization(self, postgres):
        row = self._result(postgres)[(None, None)]
        used = sum(tx["blobGasUsed"] for tx in self._txs)
        limit, target = _blob_capacity(self._txs)
        assert row["blob_space_utilization"] == pytest.approx(used / limit)
        assert row["blob_space_target_utilization"] == pytest.approx(used / target)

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

    def test_eth_only_hour_has_zero_execution_fees(self, postgres):
        # The hour has no blob transactions, so no transaction has missing
        # execution fee data.
        start = datetime(2025, 2, 1, 4, 0, tzinfo=UTC)
        row = _query_metrics_table(postgres, "hourly_metrics", start)[(None, None)]
        assert row["total_execution_base_fee"] == 0
        assert row["total_priority_fee"] == 0

    def test_daily_execution_fees_are_not_null_with_eth_only_hours(self, postgres):
        row = self._daily_row(postgres)
        assert row["total_execution_base_fee"] is not None
        assert row["total_priority_fee"] is not None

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
    "total_execution_base_fee_usd",
    "total_priority_fee_usd",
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
            assert row["total_execution_base_fee"] > 0
            for column in _USD_COLUMNS:
                assert row[column] is None
            assert row["total_usd_priced_transactions"] == 0


# ---------------------------------------------------------------------------
# Hours without blob transactions
# ---------------------------------------------------------------------------

# The indexer sent the boundaries of 2025-02-05 from 02:00 to 21:00. Only
# 16:00 has blob transactions.
_BOUNDARY_DAY = datetime(2025, 2, 5, tzinfo=UTC)
_BOUNDARIES_FROM = _BOUNDARY_DAY.replace(hour=2)
_BOUNDARIES_TO = _BOUNDARY_DAY.replace(hour=21)
_BOUNDARY_DAY_HOURS = [_BOUNDARY_DAY + timedelta(hours=h) for h in range(24)]
_BOUNDARY_DAY_TIMES = {
    _BOUNDARIES_FROM + timedelta(hours=h)
    for h in range(int((_BOUNDARIES_TO - _BOUNDARIES_FROM) / timedelta(hours=1)) + 1)
}


@pytest.mark.integration
class TestHoursWithoutBlobTransactions:
    """An hour with both boundaries and no blob transactions gets a global row.

    Its blob space is then in the daily totals, so the utilization of the day
    is not too high.
    """

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_metrics):  # noqa: ARG002
        _insert_boundaries(postgres, _BOUNDARY_DAY_TIMES)
        for hour in _BOUNDARY_DAY_HOURS:
            _run_asset(postgres, hour.strftime("%Y-%m-%dT%H:%M"), hourly_metrics)
        _run_asset(postgres, _BOUNDARY_DAY.strftime("%Y-%m-%d"), daily_metrics)
        yield
        _delete_boundaries(postgres, _BOUNDARY_DAY_TIMES - _FIXTURE_BOUNDARY_TIMES)

    def test_hour_with_both_boundaries_gets_only_a_global_row(self, postgres):
        hour = _BOUNDARY_DAY.replace(hour=10)
        result = _query_metrics_table(postgres, "hourly_metrics", hour)

        assert list(result) == [(None, None)]
        row = result[(None, None)]
        assert row["total_transactions"] == 0
        assert row["total_blocks"] == 0
        assert row["total_blob_gas_used"] == 0
        assert row["blob_space_utilization"] == 0
        assert row["total_blobs"] is None
        assert all(row[c] is None for c in BLOB_USAGE_COLUMNS)
        # No transaction has missing execution fee data, so the fees are 0.
        assert row["total_execution_base_fee"] == 0
        assert row["total_priority_fee"] == 0
        limit, target = _hour_blob_capacity(hour)
        assert row["total_blob_gas_limit"] == limit
        assert row["total_blob_gas_target"] == target
        assert row["total_chain_blocks"] == _hour_chain_blocks(hour)

    def test_hour_capacity_does_not_count_missed_slots(self, postgres):
        hour = _BOUNDARY_DAY.replace(hour=10)
        row = _query_metrics_table(postgres, "hourly_metrics", hour)[(None, None)]
        fork = CHAIN_FORKS[1].forks[0]
        slots_capacity = 300 * fork.max_blobs_per_block * GAS_PER_BLOB

        assert row["total_blob_gas_limit"] < slots_capacity
        assert row["total_chain_blocks"] < 300

    @pytest.mark.parametrize("hour", [1, 21, 23])
    def test_hour_without_both_boundaries_gets_no_row(self, postgres, hour):
        period_start = _BOUNDARY_DAY.replace(hour=hour)
        assert _query_metrics_table(postgres, "hourly_metrics", period_start) == {}

    def test_daily_blob_space_counts_each_hour_with_both_boundaries(self, postgres):
        hours = [
            h for h in _BOUNDARY_DAY_HOURS if _BOUNDARIES_FROM <= h < _BOUNDARIES_TO
        ]
        capacities = [_hour_blob_capacity(h) for h in hours]

        row = _query_metrics_table(postgres, "daily_metrics", _BOUNDARY_DAY)[
            (None, None)
        ]

        assert row["total_blob_gas_limit"] == sum(c[0] for c in capacities)
        assert row["total_blob_gas_target"] == sum(c[1] for c in capacities)
        assert row["total_chain_blocks"] == sum(_hour_chain_blocks(h) for h in hours)
        # 16:00 is the only hour of the day with blob transactions.
        assert row["total_transactions"] == len(_HOUR_TXS)
        # The hours without blobs do not make the range counts incomplete.
        assert sum(row[c] for c in BLOB_USAGE_COLUMNS) == row["total_blobs"]


@pytest.mark.integration
class TestChainBlocksOfRollups:
    """A rollup has no block count when an hour has a limit but no block count.

    Such an hour was aggregated before total_chain_blocks was added. Then
    total_blob_gas_limit / total_chain_blocks is never too high.
    """

    @pytest.fixture(autouse=True)
    def setup_metrics(self, postgres, clean_metrics):  # noqa: ARG002
        _insert_boundaries(postgres, _BOUNDARY_DAY_TIMES)
        for hour in _BOUNDARY_DAY_HOURS:
            _run_asset(postgres, hour.strftime("%Y-%m-%dT%H:%M"), hourly_metrics)
        yield
        _delete_boundaries(postgres, _BOUNDARY_DAY_TIMES - _FIXTURE_BOUNDARY_TIMES)
        with postgres.get_connection() as conn:
            _delete_all_tables(conn)
            conn.commit()

    def _set_null(self, postgres, hour: datetime, columns: list[str]):
        assignments = ", ".join(f"{c} = NULL" for c in columns)
        with postgres.get_connection() as conn:
            conn.execute(
                text(
                    f"UPDATE hourly_metrics SET {assignments}"  # noqa: S608
                    " WHERE period_start = :ps"
                    " AND category IS NULL AND rollup IS NULL",
                ),
                {"ps": hour},
            )
            conn.commit()

    def _daily_row(self, postgres) -> dict:
        _run_asset(postgres, _BOUNDARY_DAY.strftime("%Y-%m-%d"), daily_metrics)
        return _query_metrics_table(postgres, "daily_metrics", _BOUNDARY_DAY)[
            (None, None)
        ]

    def test_hour_with_a_limit_and_no_block_count_gives_null(self, postgres):
        # As an hour from before the column was added
        self._set_null(postgres, _BOUNDARY_DAY.replace(hour=10), ["total_chain_blocks"])

        row = self._daily_row(postgres)
        # The all-time row reads a past year from yearly_metrics.
        _run_asset(postgres, _BOUNDARY_DAY.strftime("%Y-%m"), monthly_metrics)
        _run_asset(postgres, _BOUNDARY_DAY.strftime("%Y"), yearly_metrics)
        all_time_metrics(postgres=postgres)
        all_time = _query_all_time_metrics(postgres)[(None, None)]

        assert row["total_blob_gas_limit"] is not None
        assert row["total_chain_blocks"] is None
        assert all_time["total_blob_gas_limit"] is not None
        assert all_time["total_chain_blocks"] is None

    def test_hour_without_a_limit_and_a_block_count_does_not_give_null(
        self, postgres,
    ):
        # As an hour with a missing boundary
        hour = _BOUNDARY_DAY.replace(hour=10)
        self._set_null(
            postgres,
            hour,
            ["total_blob_gas_limit", "total_blob_gas_target", "total_chain_blocks"],
        )
        before = self._sums_without(postgres, hour)

        row = self._daily_row(postgres)

        # The limit and the block count come from the same hours.
        assert row["total_chain_blocks"] == before["total_chain_blocks"]
        assert row["total_blob_gas_limit"] == before["total_blob_gas_limit"]

    def _sums_without(self, postgres, hour: datetime) -> dict:
        with postgres.get_connection() as conn:
            return dict(
                conn.execute(
                    text(
                        "SELECT SUM(total_chain_blocks) AS total_chain_blocks,"
                        " SUM(total_blob_gas_limit) AS total_blob_gas_limit"
                        " FROM hourly_metrics"
                        " WHERE category IS NULL AND rollup IS NULL"
                        " AND period_start >= :day AND period_start < :next_day"
                        " AND period_start <> :hour",
                    ),
                    {
                        "day": _BOUNDARY_DAY,
                        "next_day": _BOUNDARY_DAY + timedelta(days=1),
                        "hour": hour,
                    },
                ).mappings().one(),
            )


# Pectra activates at 10:05:11 in this hour, so its capacity has two parts.
_FORK_HOUR = datetime(2025, 5, 7, 10, tzinfo=UTC)
_FORK_ACTIVATION = CHAIN_FORKS[1].forks[1].activation_date


@pytest.mark.integration
class TestBlobCapacityBoundaries:
    """The capacity of an hour needs all the boundaries of its parts."""

    @pytest.fixture(autouse=True)
    def clean_boundaries(self, postgres, clean_metrics):  # noqa: ARG002
        times = _hour_boundary_times(_FORK_HOUR)
        yield
        _delete_boundaries(postgres, times)
        with postgres.get_connection() as conn:
            _delete_all_tables(conn)
            conn.commit()

    def test_fork_hour_gets_the_capacity_of_each_fork_part(self, postgres):
        times = _hour_boundary_times(_FORK_HOUR)
        assert _FORK_ACTIVATION in times
        _insert_boundaries(postgres, times)

        row = _hour_row(postgres, _FORK_HOUR)

        limit, target = _hour_blob_capacity(_FORK_HOUR)
        old, new = CHAIN_FORKS[1].forks[0], CHAIN_FORKS[1].forks[1]
        blocks_before = _block_number_before(_FORK_ACTIVATION) - _block_number_before(
            _FORK_HOUR,
        )
        blocks_after = _block_number_before(
            _FORK_HOUR + timedelta(hours=1),
        ) - _block_number_before(_FORK_ACTIVATION)
        assert limit == GAS_PER_BLOB * (
            blocks_before * old.max_blobs_per_block
            + blocks_after * new.max_blobs_per_block
        )
        assert row["total_blob_gas_limit"] == limit
        assert row["total_blob_gas_target"] == target
        # The parts of the hour have together all the blocks of the hour.
        assert row["total_chain_blocks"] == blocks_before + blocks_after
        assert row["total_chain_blocks"] == _hour_chain_blocks(_FORK_HOUR)

    def test_fork_hour_without_the_activation_boundary_has_null_capacity(
        self, postgres,
    ):
        _insert_boundaries(
            postgres, {_FORK_HOUR, _FORK_HOUR + timedelta(hours=1)},
        )

        row = _hour_row(postgres, _FORK_HOUR)

        assert row["total_transactions"] == 0
        assert row["total_blob_gas_limit"] is None
        assert row["total_blob_gas_target"] is None
        assert row["total_chain_blocks"] is None
        assert row["blob_space_utilization"] is None

    def test_hour_of_an_unknown_chain_has_null_capacity(self, postgres, monkeypatch):
        monkeypatch.setattr(
            assets_module, "AGGREGATE_TX_HOURLY_SQL", build_tx_hourly_sql(9999),
        )

        row = _hour_row(postgres, HOURLY_PERIOD_START)

        assert row["total_transactions"] == len(_HOUR_TXS)
        assert row["total_blob_gas_limit"] is None
        assert row["total_blob_gas_target"] is None
        assert row["total_chain_blocks"] is None


# The fixture boundaries have made-up block numbers, and the fixture blocks
# have small numbers (1001 to 1008). The tests of an hour without its end
# boundary thus set the block numbers of the boundaries that they need.
# 2025-02-05 16:00 has blocks 1007 (16:00:00) and 1008 (16:59:59).
# 2025-02-01 12:00 has block 1005 (12:05:00).
_EARLY_BLOCK_HOUR = datetime(2025, 2, 1, 12, tzinfo=UTC)


@pytest.mark.integration
class TestBlobCapacityWithoutEndBoundary:
    """An hour without its end boundary counts blocks up to its last blob block.

    This is the in-progress hour, or an hour that the indexer did not complete
    yet.
    """

    @pytest.fixture(autouse=True)
    def restore_boundaries(self, postgres, clean_metrics):  # noqa: ARG002
        times = (
            _hour_boundary_times(HOURLY_PERIOD_START)
            | _hour_boundary_times(_EARLY_BLOCK_HOUR)
            | {HOURLY_PERIOD_START + timedelta(minutes=30)}
            | {_EARLY_BLOCK_HOUR + timedelta(minutes=30)}
        )
        yield
        _delete_boundaries(postgres, times)
        _insert_boundaries(postgres, _FIXTURE_BOUNDARY_TIMES & times)
        with postgres.get_connection() as conn:
            _delete_all_tables(conn)
            conn.commit()

    def test_counts_the_blocks_up_to_the_last_block_with_blobs(self, postgres):
        _set_boundary(postgres, HOURLY_PERIOD_START, 1000)
        _delete_boundaries(postgres, {HOURLY_PERIOD_END})
        fork = CHAIN_FORKS[1].forks[0]

        row = _hour_row(postgres, HOURLY_PERIOD_START)

        # Blocks 1001 to 1008. The blocks without blobs count too.
        assert row["total_chain_blocks"] == 8
        assert row["total_blob_gas_limit"] == (
            8 * fork.max_blobs_per_block * GAS_PER_BLOB
        )
        assert row["total_blob_gas_target"] == (
            8 * fork.target_blobs_per_block * GAS_PER_BLOB
        )
        used = sum(tx["blobGasUsed"] for tx in _HOUR_TXS)
        assert row["blob_space_utilization"] == pytest.approx(
            used / (8 * fork.max_blobs_per_block * GAS_PER_BLOB),
        )

    def test_hour_without_its_start_boundary_has_null_capacity(self, postgres):
        _delete_boundaries(postgres, {HOURLY_PERIOD_START})

        row = _hour_row(postgres, HOURLY_PERIOD_START)

        assert row["total_transactions"] == len(_HOUR_TXS)
        assert row["total_chain_blocks"] is None
        assert row["total_blob_gas_limit"] is None
        assert row["blob_space_utilization"] is None

    def test_fork_before_the_last_block_uses_the_activation_boundary(
        self, postgres, monkeypatch,
    ):
        activation = HOURLY_PERIOD_START + timedelta(minutes=30)
        _use_fork_at(monkeypatch, activation, 12, 8)
        old = CHAIN_FORKS[1].forks[0]
        _set_boundary(postgres, HOURLY_PERIOD_START, 1006)
        _set_boundary(postgres, activation, 1007)
        _delete_boundaries(postgres, {HOURLY_PERIOD_END})

        row = _hour_row(postgres, HOURLY_PERIOD_START)

        # Block 1007 is before the activation, and block 1008 is after it.
        assert row["total_chain_blocks"] == 2
        assert row["total_blob_gas_limit"] == GAS_PER_BLOB * (
            old.max_blobs_per_block + 12
        )
        assert row["total_blob_gas_target"] == GAS_PER_BLOB * (
            old.target_blobs_per_block + 8
        )

    def test_fork_before_the_last_block_needs_the_activation_boundary(
        self, postgres, monkeypatch,
    ):
        activation = HOURLY_PERIOD_START + timedelta(minutes=30)
        _use_fork_at(monkeypatch, activation, 12, 8)
        _set_boundary(postgres, HOURLY_PERIOD_START, 1006)
        _delete_boundaries(postgres, {activation, HOURLY_PERIOD_END})

        row = _hour_row(postgres, HOURLY_PERIOD_START)

        assert row["total_chain_blocks"] is None
        assert row["total_blob_gas_limit"] is None

    def test_fork_after_the_last_block_is_not_counted(self, postgres, monkeypatch):
        activation = _EARLY_BLOCK_HOUR + timedelta(minutes=30)
        _use_fork_at(monkeypatch, activation, 12, 8)
        old = CHAIN_FORKS[1].forks[0]
        _set_boundary(postgres, _EARLY_BLOCK_HOUR, 1004)
        _delete_boundaries(
            postgres, {activation, _EARLY_BLOCK_HOUR + timedelta(hours=1)},
        )

        row = _hour_row(postgres, _EARLY_BLOCK_HOUR)

        # Only block 1005, before the activation. The part after the
        # activation has no known blocks yet.
        assert row["total_chain_blocks"] == 1
        assert row["total_blob_gas_limit"] == old.max_blobs_per_block * GAS_PER_BLOB
        assert row["total_blob_gas_target"] == (
            old.target_blobs_per_block * GAS_PER_BLOB
        )


# ---------------------------------------------------------------------------
# Execution fee NULL rule tests
# ---------------------------------------------------------------------------

# The fixtures leave out the execution fee data of one transaction of the
# hourly window, which has no rollup, and of the block of the only BASE
# transaction of January 2025. These tests make sure that the fixtures give
# NULL rows and complete rows, so the mixin tests check both cases.
_EXECUTION_FEE_COLUMNS = (
    "total_execution_base_fee",
    "total_priority_fee",
    "total_execution_base_fee_usd",
    "total_priority_fee_usd",
)


@pytest.mark.integration
class TestExecutionFeesOfIncompleteRows:
    """The execution fees of a row are NULL when one transaction has no data."""

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_metrics):  # noqa: ARG002
        _seed_hourly(postgres)
        _seed_daily(postgres)
        _seed_monthly(postgres)

    def _assert_execution_fees(self, row: dict, *, complete: bool):
        if complete:
            # The USD columns can also be NULL when a minute has no ETH/USD
            # price, so only the wei columns are checked.
            assert row["total_execution_base_fee"] is not None
            assert row["total_priority_fee"] is not None
        else:
            for column in _EXECUTION_FEE_COLUMNS:
                assert row[column] is None, column

    def test_hourly_row_with_incomplete_tx_is_null(self, postgres):
        result = _query_metrics_table(postgres, "hourly_metrics", HOURLY_PERIOD_START)
        self._assert_execution_fees(result[(None, None)], complete=False)
        self._assert_execution_fees(result[("other", None)], complete=False)

    def test_hourly_rows_with_complete_txs_are_not_null(self, postgres):
        result = _query_metrics_table(postgres, "hourly_metrics", HOURLY_PERIOD_START)
        self._assert_execution_fees(result[("rollup", None)], complete=True)
        self._assert_execution_fees(result[(None, "optimism")], complete=True)

    def test_rollup_of_incomplete_block_is_null(self, postgres):
        result = _query_metrics_table(postgres, "monthly_metrics", MONTHLY_PERIOD_START)
        self._assert_execution_fees(result[(None, None)], complete=False)
        self._assert_execution_fees(result[(None, "base")], complete=False)
        self._assert_execution_fees(result[(None, "optimism")], complete=True)

    def test_rollup_of_complete_rows_is_not_null(self, postgres):
        result = _query_metrics_table(postgres, "daily_metrics", DAILY_PERIOD_START)
        for row in result.values():
            self._assert_execution_fees(row, complete=True)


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


# The first hour of the daily partition of the fixture data. Its rows lose
# their range counts, as rows from before the range columns existed.
_HOUR_WITHOUT_RANGES = min(
    datetime.fromisoformat(key).replace(tzinfo=UTC)
    for key in _unique_hourly_partition_keys()
    if key.startswith(DAILY_PARTITION_KEY)
)
# The week, month and year of _HOUR_WITHOUT_RANGES (2025-02-01).
_WEEK_WITHOUT_RANGES = datetime(2025, 1, 27, tzinfo=UTC)
_MONTH_WITHOUT_RANGES = datetime(2025, 2, 1, tzinfo=UTC)
_YEAR_WITHOUT_RANGES = datetime(2025, 1, 1, tzinfo=UTC)


@pytest.mark.integration
class TestRangesOfIncompletePeriods:
    """A period with an incomplete source row gets no range counts.

    An incomplete source row has blobs and no range counts. A partial sum
    would not add up to total_blobs.
    """

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_metrics):  # noqa: ARG002
        _seed_hourly(postgres)
        with postgres.get_connection() as conn:
            conn.execute(
                text(
                    "UPDATE hourly_metrics SET total_blobs_usage_0_25 = NULL,"
                    " total_blobs_usage_25_50 = NULL,"
                    " total_blobs_usage_50_75 = NULL,"
                    " total_blobs_usage_75_100 = NULL"
                    " WHERE period_start = :ps",
                ),
                {"ps": _HOUR_WITHOUT_RANGES},
            )
            conn.commit()
        _seed_daily(postgres)
        _run_asset(postgres, f"{_WEEK_WITHOUT_RANGES:%Y-%m-%d}", weekly_metrics)
        _seed_monthly(postgres)
        _seed_yearly(postgres)
        all_time_metrics(postgres=postgres)

    def _dimensions_without_ranges(self, postgres) -> set:
        return set(
            _query_metrics_table(postgres, "hourly_metrics", _HOUR_WITHOUT_RANGES),
        )

    def test_day_gets_no_ranges_for_the_dimensions_of_the_hour(self, postgres):
        dimensions = self._dimensions_without_ranges(postgres)
        rows = _query_metrics_table(postgres, "daily_metrics", DAILY_PERIOD_START)

        assert dimensions
        for key, row in rows.items():
            assert row["total_blobs"] is not None, key
            if key in dimensions:
                assert all(row[c] is None for c in BLOB_USAGE_COLUMNS), key
            else:
                assert sum(row[c] for c in BLOB_USAGE_COLUMNS) == row["total_blobs"]

    @pytest.mark.parametrize(
        ("table", "period_start"),
        [
            ("weekly_metrics", _WEEK_WITHOUT_RANGES),
            ("monthly_metrics", _MONTH_WITHOUT_RANGES),
            ("yearly_metrics", _YEAR_WITHOUT_RANGES),
        ],
    )
    def test_larger_periods_get_no_ranges_for_the_dimensions_of_the_hour(
        self,
        postgres,
        table,
        period_start,
    ):
        dimensions = self._dimensions_without_ranges(postgres)
        rows = _query_metrics_table(postgres, table, period_start)

        assert dimensions <= set(rows)
        for key in dimensions:
            assert rows[key]["total_blobs"] is not None, key
            assert all(rows[key][c] is None for c in BLOB_USAGE_COLUMNS), key

    def test_all_time_gets_no_ranges(self, postgres):
        row = _query_all_time_metrics(postgres)[(None, None)]

        assert row["total_blobs"] is not None
        assert all(row[c] is None for c in BLOB_USAGE_COLUMNS)

    def test_other_days_keep_their_ranges(self, postgres):
        for key in _unique_daily_partition_keys():
            if key == DAILY_PARTITION_KEY:
                continue
            day = datetime.fromisoformat(key).replace(tzinfo=UTC)
            for row in _query_metrics_table(postgres, "daily_metrics", day).values():
                assert sum(row[c] for c in BLOB_USAGE_COLUMNS) == row["total_blobs"]


def _hourly_rows_of_day(postgres: PostgresResource, day: datetime) -> list[dict]:
    with postgres.get_connection() as conn:
        rows = conn.execute(
            text(
                "SELECT * FROM hourly_metrics"
                " WHERE period_start >= :start AND period_start < :end",
            ),
            {"start": day, "end": day + timedelta(days=1)},
        ).mappings().fetchall()
    return [dict(row) for row in rows]


@pytest.mark.integration
class TestRangesOfUnequalHours:
    """A period adds up the range counts of its hours.

    The hours of a day have different numbers of blobs, and a dimension can
    have no blobs in some hours. The range counts of the day are the sums of
    the counts of the hours, not an average of the shares of the hours.
    """

    @pytest.fixture(scope="class", autouse=True)
    def setup_metrics(self, postgres, clean_metrics):  # noqa: ARG002
        _seed_hourly(postgres)
        _seed_daily(postgres)

    def _days(self) -> list[datetime]:
        return [
            datetime.fromisoformat(key).replace(tzinfo=UTC)
            for key in _unique_daily_partition_keys()
        ]

    def test_fixture_has_a_day_with_hours_of_unequal_blob_counts(self, postgres):
        def blob_counts(day):
            return {
                row["total_blobs"]
                for row in _hourly_rows_of_day(postgres, day)
                if row["category"] is None and row["rollup"] is None
            }

        assert any(len(blob_counts(day)) > 1 for day in self._days())

    def test_day_ranges_are_the_sums_of_the_hour_ranges(self, postgres):
        for day in self._days():
            expected: dict = {}
            for row in _hourly_rows_of_day(postgres, day):
                if row["total_blobs"] is None:
                    continue
                counts = expected.setdefault(
                    (row["category"], row["rollup"]),
                    dict.fromkeys(BLOB_USAGE_COLUMNS, 0),
                )
                for column in BLOB_USAGE_COLUMNS:
                    counts[column] += row[column]

            rows = _query_metrics_table(postgres, "daily_metrics", day)

            for key, counts in expected.items():
                assert _range_counts(rows[key]) == counts, (day, key)

    def test_dimension_without_blobs_in_an_hour_keeps_its_day_ranges(
        self,
        postgres,
    ):
        found = False
        for day in self._days():
            hours = _hourly_rows_of_day(postgres, day)
            hour_count = len({row["period_start"] for row in hours})
            keys_per_hour: dict = {}
            for row in hours:
                key = (row["category"], row["rollup"])
                keys_per_hour[key] = keys_per_hour.get(key, 0) + 1
            rows = _query_metrics_table(postgres, "daily_metrics", day)
            for key, count in keys_per_hour.items():
                if count < hour_count:
                    found = True
                    row = rows[key]
                    assert sum(row[c] for c in BLOB_USAGE_COLUMNS) == (
                        row["total_blobs"]
                    ), (day, key)

        assert found


# ---------------------------------------------------------------------------
# Blob usage range limits
# ---------------------------------------------------------------------------

_BLOB_SIZE = 131_072

# The usage sizes at and next to each range limit, with the range that each
# one goes in. A value at a limit goes in the higher range. The last range
# includes 100%. The ranges are written here, not calculated with
# _usage_column, so that the test does not use a copy of the rule.
_LIMIT_USAGE_SIZES = [
    (0, "total_blobs_usage_0_25"),
    (_BLOB_SIZE // 4 - 1, "total_blobs_usage_0_25"),
    (_BLOB_SIZE // 4, "total_blobs_usage_25_50"),
    (_BLOB_SIZE // 2 - 1, "total_blobs_usage_25_50"),
    (_BLOB_SIZE // 2, "total_blobs_usage_50_75"),
    (_BLOB_SIZE * 3 // 4 - 1, "total_blobs_usage_50_75"),
    (_BLOB_SIZE * 3 // 4, "total_blobs_usage_75_100"),
    (_BLOB_SIZE - 1, "total_blobs_usage_75_100"),
    (_BLOB_SIZE, "total_blobs_usage_75_100"),
]

# The blobs of 2025-02-05 16:00 get the limit usage sizes, in turn. Some
# of them are also in 2025-02-01 12:00, so they count in both hours.
_LIMITS_HOUR = datetime(2025, 2, 5, 16, tzinfo=UTC)
_REPEAT_HOUR = datetime(2025, 2, 1, 12, tzinfo=UTC)


_FORKED_TXS = {(f["hash"], f["blockHash"]) for f in _FIXTURES["transactionForks"]}


def _hour_blob_hashes(hour: datetime) -> list[str]:
    """Return the blob of each occurrence in the hour, without forked ones."""
    key = hour.strftime("%Y-%m-%dT%H")
    return [
        b["blobHash"]
        for b in _FIXTURES["blobsOnTxs"]
        if b["blockTimestamp"][:13] == key
        and (b["txHash"], b["blockHash"]) not in _FORKED_TXS
    ]


_LIMIT_USAGES = {
    blob_hash: _LIMIT_USAGE_SIZES[i % len(_LIMIT_USAGE_SIZES)]
    for i, blob_hash in enumerate(sorted(set(_hour_blob_hashes(_LIMITS_HOUR))))
}
_FIXTURE_USAGE_SIZES = {b["versionedHash"]: b["usageSize"] for b in _FIXTURES["blobs"]}


def _set_usage_sizes(postgres: PostgresResource, sizes: dict[str, int]) -> None:
    with postgres.get_connection() as conn:
        for blob_hash, usage_size in sizes.items():
            conn.execute(
                text("UPDATE blob SET usage_size = :u WHERE versioned_hash = :h"),
                {"u": usage_size, "h": blob_hash},
            )
        conn.commit()


def _aggregate_hour(postgres: PostgresResource, hour: datetime) -> dict:
    _run_asset(postgres, hour.strftime("%Y-%m-%dT%H:%M"), hourly_metrics)
    return _query_metrics_table(postgres, "hourly_metrics", hour)[(None, None)]


def _range_counts(row: dict) -> dict[str, int]:
    return {column: row[column] for column in BLOB_USAGE_COLUMNS}


@pytest.mark.integration
class TestBlobUsageRangeLimits:
    """A blob goes in the range of its usage size, also at a range limit."""

    @pytest.fixture(autouse=True)
    def limit_usage_sizes(self, postgres, clean_metrics):  # noqa: ARG002
        _set_usage_sizes(postgres, {h: u for h, (u, _) in _LIMIT_USAGES.items()})
        yield
        _set_usage_sizes(
            postgres, {h: _FIXTURE_USAGE_SIZES[h] for h in _LIMIT_USAGES},
        )

    def test_value_at_a_limit_goes_in_the_higher_range(self, postgres):
        expected = dict.fromkeys(BLOB_USAGE_COLUMNS, 0)
        for blob_hash in _hour_blob_hashes(_LIMITS_HOUR):
            expected[_LIMIT_USAGES[blob_hash][1]] += 1

        row = _aggregate_hour(postgres, _LIMITS_HOUR)

        # The hour has a blob with zero usage and a full blob.
        assert {0, _BLOB_SIZE} <= {u for u, _ in _LIMIT_USAGES.values()}
        assert _range_counts(row) == expected

    def test_repeated_blob_counts_in_each_occurrence(self, postgres):
        repeated = set(_hour_blob_hashes(_REPEAT_HOUR)) & set(_LIMIT_USAGES)
        expected = dict.fromkeys(BLOB_USAGE_COLUMNS, 0)
        for blob_hash in _hour_blob_hashes(_REPEAT_HOUR):
            if blob_hash in repeated:
                expected[_LIMIT_USAGES[blob_hash][1]] += 1
            else:
                usage = _FIXTURE_USAGE_SIZES[blob_hash]
                expected[_usage_column(usage, _BLOB_SIZE)] += 1

        row = _aggregate_hour(postgres, _REPEAT_HOUR)

        assert repeated
        assert _range_counts(row) == expected

    def test_blob_twice_in_the_same_hour_counts_two_times(self, postgres):
        before = _aggregate_hour(postgres, _LIMITS_HOUR)
        blob_hash = min(_LIMIT_USAGES)
        column = _LIMIT_USAGES[blob_hash][1]
        params = {"blob_hash": blob_hash, "hour": _LIMITS_HOUR}
        # A second occurrence of the blob, in a transaction of the same hour
        # that already has it. The index is free in that transaction.
        with postgres.get_connection() as conn:
            conn.execute(
                text(
                    "INSERT INTO blobs_on_transactions (blob_hash, block_hash,"
                    " block_number, block_timestamp, tx_hash, tx_index, index)"
                    " SELECT blob_hash, block_hash, block_number,"
                    " block_timestamp, tx_hash, tx_index, 1000"
                    " FROM blobs_on_transactions"
                    " WHERE blob_hash = :blob_hash"
                    " AND DATE_TRUNC('hour', block_timestamp) = :hour"
                    " LIMIT 1",
                ),
                params,
            )
            conn.commit()
        try:
            after = _aggregate_hour(postgres, _LIMITS_HOUR)
        finally:
            with postgres.get_connection() as conn:
                conn.execute(
                    text(
                        "DELETE FROM blobs_on_transactions"
                        " WHERE blob_hash = :blob_hash AND index = 1000",
                    ),
                    {"blob_hash": blob_hash},
                )
                conn.commit()

        expected = _range_counts(before)
        expected[column] += 1
        assert after["total_blobs"] == before["total_blobs"] + 1
        assert _range_counts(after) == expected

    def test_new_aggregation_moves_a_corrected_blob(self, postgres):
        blob_hash = next(
            h
            for h, (_, column) in _LIMIT_USAGES.items()
            if column == "total_blobs_usage_0_25"
        )
        before = _range_counts(_aggregate_hour(postgres, _LIMITS_HOUR))

        _set_usage_sizes(postgres, {blob_hash: _BLOB_SIZE})
        after = _range_counts(_aggregate_hour(postgres, _LIMITS_HOUR))

        assert after["total_blobs_usage_0_25"] == before["total_blobs_usage_0_25"] - 1
        assert (
            after["total_blobs_usage_75_100"]
            == before["total_blobs_usage_75_100"] + 1
        )

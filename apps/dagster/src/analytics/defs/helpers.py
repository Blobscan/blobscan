from __future__ import annotations

import json
import os
import time
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from collections.abc import Sequence

    import dagster as dg
    from sqlalchemy.engine import Connection
    from sqlalchemy.sql.elements import TextClause

    from analytics.defs.resources.postgres import PostgresResource

from sqlalchemy import text

SQL_DIR = Path(__file__).parent / "sql"

SQL_TEMPLATE = (SQL_DIR / "aggregate.sql").read_text()

# The start of the metrics partitions of each chain, when
# DAGSTER_METRICS_START_DATE is not set. It is at or before the first fork of
# the chain in chain_forks.json. Do not change a value: the partition keys
# start from it.
METRICS_PARTITION_START = {
    1: "2024-03-13T13:55",
    11155111: "2024-01-30T22:51",
    560048: "2025-03-17T12:00",
    100: "2024-03-11T18:30",
}

# The blob gas of one blob. It is the same in all the forks.
GAS_PER_BLOB = 131_072

# The forks of each chain. packages/chains makes this file. Do not edit it.
# To update it, run `pnpm --filter @blobscan/chains export:chain-forks`.
CHAIN_FORKS_PATH = Path(__file__).parent / "chain_forks.json"


@dataclass(frozen=True)
class ChainFork:
    """The activation and the blob limits of a fork of a chain."""

    fork: str
    activation_slot: int
    activation_date: datetime
    max_blobs_per_block: int
    target_blobs_per_block: int


@dataclass(frozen=True)
class ChainForks:
    """The forks of a chain, in activation order."""

    name: str
    seconds_per_slot: int
    forks: tuple[ChainFork, ...]

    @property
    def genesis(self) -> datetime:
        """Return the start time of slot 0.

        The latest fork is the time anchor, as in the Chain class of
        @blobscan/chains.
        """
        anchor = self.forks[-1]
        return anchor.activation_date - timedelta(
            seconds=anchor.activation_slot * self.seconds_per_slot,
        )


def load_chain_forks(path: Path = CHAIN_FORKS_PATH) -> dict[int, ChainForks]:
    """Read the chain forks file. The keys of the result are chain ids."""
    data = json.loads(path.read_text())
    return {
        int(chain_id): ChainForks(
            name=chain["name"],
            seconds_per_slot=chain["secondsPerSlot"],
            forks=tuple(
                ChainFork(
                    fork=fork["fork"],
                    activation_slot=fork["activationSlot"],
                    activation_date=datetime.fromisoformat(fork["activationDate"]),
                    max_blobs_per_block=fork["maxBlobsPerBlock"],
                    target_blobs_per_block=fork["targetBlobsPerBlock"],
                )
                for fork in chain["forks"]
            ),
        )
        for chain_id, chain in data.items()
    }


CHAIN_FORKS: dict[int, ChainForks] = load_chain_forks()


def get_chain_id() -> int | None:
    """Return the CHAIN_ID environment variable, or None if it is not a number."""
    try:
        return int(os.getenv("CHAIN_ID", "").strip())
    except ValueError:
        return None


def build_chain_forks_sql(chain_id: int | None) -> str:
    """Return a SELECT statement that gives the forks of the chain.

    Each row is a fork: starts_at, ends_at (NULL for the latest fork), the
    start time of slot 0, the slot length in seconds, and the blob gas limit
    and target of a block. When Dagster does not know the chain, the statement
    gives no rows. Then the blob space metrics are NULL.
    """
    columns = (
        "NULL::TIMESTAMP AS starts_at, NULL::TIMESTAMP AS ends_at, "
        "NULL::TIMESTAMP AS genesis, NULL::INT AS seconds_per_slot, "
        "NULL::NUMERIC AS blob_gas_limit, NULL::NUMERIC AS blob_gas_target"
    )
    chain = CHAIN_FORKS.get(chain_id) if chain_id is not None else None
    if chain is None:
        return f"SELECT {columns} WHERE FALSE"

    def sql_timestamp(value: datetime | None) -> str:
        if value is None:
            return "NULL::TIMESTAMP"
        return f"TIMESTAMP '{value.astimezone(UTC):%Y-%m-%d %H:%M:%S}'"

    forks = chain.forks
    # Each fork ends when the next fork starts. The latest fork has no end.
    ends: list[datetime | None] = [fork.activation_date for fork in forks[1:]]
    ends.append(None)
    rows = [
        f"SELECT {sql_timestamp(fork.activation_date)}, "
        f"{sql_timestamp(ends_at)}, "
        f"{sql_timestamp(chain.genesis)}, "
        f"{chain.seconds_per_slot}, "
        f"{fork.max_blobs_per_block * GAS_PER_BLOB}::NUMERIC, "
        f"{fork.target_blobs_per_block * GAS_PER_BLOB}::NUMERIC"
        for fork, ends_at in zip(forks, ends, strict=True)
    ]
    return f"SELECT {columns} WHERE FALSE\nUNION ALL\n" + "\nUNION ALL\n".join(rows)


TRUNC_UNITS = frozenset({"day", "week", "month", "year"})


def build_aggregate_sql(source: str, target: str, trunc: str):
    if trunc not in TRUNC_UNITS:
        msg = f"Invalid trunc {trunc!r}, expected one of {sorted(TRUNC_UNITS)}"
        raise ValueError(msg)

    sql = (
        SQL_TEMPLATE.replace("{{source_table}}", source)
        .replace("{{target_table}}", target)
        .replace("{{trunc}}", trunc)
    )
    # Fail at import time rather than with a Postgres syntax error at run time
    if "{{" in sql or "}}" in sql:
        msg = "Unresolved placeholder in aggregate SQL template"
        raise ValueError(msg)

    return text(sql)


TX_HOURLY_SQL_TEMPLATE = (SQL_DIR / "aggregate_tx_hourly.sql").read_text()


def build_tx_hourly_sql(chain_id: int | None) -> TextClause:
    """Return the transaction SQL of hourly_metrics for the forks of a chain."""
    sql = TX_HOURLY_SQL_TEMPLATE.replace(
        "{{chain_forks}}", build_chain_forks_sql(chain_id),
    )
    if "{{" in sql or "}}" in sql:
        msg = "Unresolved placeholder in transaction hourly SQL template"
        raise ValueError(msg)

    return text(sql)


AGGREGATE_TX_HOURLY_SQL = build_tx_hourly_sql(get_chain_id())
AGGREGATE_BLOB_HOURLY_SQL = text((SQL_DIR / "aggregate_blob_hourly.sql").read_text())
AGGREGATE_ETH_PRICE_HOURLY_SQL = text(
    (SQL_DIR / "aggregate_eth_price_hourly.sql").read_text(),
)
AGGREGATE_ALL_TIME_SQL = text((SQL_DIR / "aggregate_all_time.sql").read_text())

ADDRESS_SQL_TEMPLATE = (SQL_DIR / "aggregate_address.sql").read_text()
ADDRESS_TRUNC_UNITS = frozenset({"hour", "day"})

AGGREGATE_ADDRESS_ALL_TIME_SQL = text(
    (SQL_DIR / "aggregate_address_all_time.sql").read_text(),
)

# address_hourly_metrics keeps only this period. The charts use hourly rows
# only for the 1d and 7d time frames, and address_daily_metrics keeps the full
# history.
ADDRESS_HOURLY_RETENTION = timedelta(days=30)


def build_address_sql(target: str, trunc: str):
    """Return the address metrics SQL that writes ``target`` per ``trunc``."""
    if trunc not in ADDRESS_TRUNC_UNITS:
        msg = f"Invalid trunc {trunc!r}, expected one of {sorted(ADDRESS_TRUNC_UNITS)}"
        raise ValueError(msg)

    sql = ADDRESS_SQL_TEMPLATE.replace("{{target_table}}", target).replace(
        "{{trunc}}", trunc,
    )
    if "{{" in sql or "}}" in sql:
        msg = "Unresolved placeholder in address SQL template"
        raise ValueError(msg)

    return text(sql)


ADDRESS_ROLLUP_SQL_TEMPLATE = (SQL_DIR / "aggregate_address_rollup.sql").read_text()
ADDRESS_ROLLUP_TRUNC_UNITS = frozenset({"week", "month", "year"})


def build_address_rollup_sql(source: str, target: str, trunc: str):
    """Return the SQL that writes ``target`` per ``trunc`` from ``source`` rows."""
    if trunc not in ADDRESS_ROLLUP_TRUNC_UNITS:
        msg = (
            f"Invalid trunc {trunc!r}, expected one of "
            f"{sorted(ADDRESS_ROLLUP_TRUNC_UNITS)}"
        )
        raise ValueError(msg)

    sql = (
        ADDRESS_ROLLUP_SQL_TEMPLATE.replace("{{source_table}}", source)
        .replace("{{target_table}}", target)
        .replace("{{trunc}}", trunc)
    )
    if "{{" in sql or "}}" in sql:
        msg = "Unresolved placeholder in address rollup SQL template"
        raise ValueError(msg)

    return text(sql)


def address_hourly_retention_cutoff(now: datetime | None = None) -> datetime:
    """Return the start of the oldest hour that address_hourly_metrics keeps."""
    now = now or datetime.now(UTC)
    cutoff = now - ADDRESS_HOURLY_RETENTION
    return cutoff.replace(minute=0, second=0, microsecond=0)


def partition_meta(context: dg.AssetExecutionContext) -> str | None:
    pk_range = getattr(context, "partition_key_range", None)
    if pk_range:
        return f"{pk_range.start}..{pk_range.end}"
    return getattr(context, "partition_key", None)


def delete_window(conn: Connection, table: str, params: dict) -> None:
    """Delete the rows of ``table`` within the [from, to) window.

    Run in the same transaction as the aggregate SQL so a re-aggregation fully
    replaces the window: groups that no longer have data (e.g. after a reorg)
    are removed instead of keeping their stale values.
    """
    conn.execute(
        text(
            f"DELETE FROM {table} "  # noqa: S608 - table names are internal constants
            "WHERE period_start >= :from AND period_start < :to",
        ),
        params,
    )


def execute_sqls_window(
    *,
    context: dg.AssetExecutionContext,
    postgres: PostgresResource,
    sqls: Sequence[TextClause],
    table: str,
    window: tuple[datetime, datetime] | None = None,
) -> list[tuple[int, int]]:
    """Replace ``table`` rows in the partition window with the result of ``sqls``.

    The delete and all statements run in one transaction, in order. Returns
    (rowcount, elapsed_ms) for each statement; the time of the delete is
    added to the first one. ``window`` replaces the partition window, for
    example to process only a part of it.
    """
    start, end = window or (
        context.partition_time_window.start,
        context.partition_time_window.end,
    )
    params = {"from": start, "to": end}

    results = []
    with postgres.transaction() as conn:
        t0 = time.perf_counter()
        delete_window(conn, table, params)
        for sql in sqls:
            res = conn.execute(sql, params)
            t1 = time.perf_counter()
            results.append((res.rowcount, int((t1 - t0) * 1000)))
            t0 = t1

    return results


def execute_sql_window(
    *,
    context: dg.AssetExecutionContext,
    postgres: PostgresResource,
    sql: TextClause,
    table: str,
    window: tuple[datetime, datetime] | None = None,
) -> tuple[int, int]:
    """Replace ``table`` rows in the partition window with the result of ``sql``.

    Returns (rowcount, elapsed_ms).
    """
    [result] = execute_sqls_window(
        context=context, postgres=postgres, sqls=[sql], table=table, window=window,
    )
    return result


def execute_full_refresh(
    *,
    postgres: PostgresResource,
    sql: TextClause,
    table: str,
) -> tuple[int, int]:
    """Replace every row of ``table`` with the result of ``sql``.

    The delete drops groups (e.g. a rollup) that no longer have data. Both run
    in one transaction, so readers see the old rows until it commits.
    Returns (rowcount, elapsed_ms).
    """
    with postgres.transaction() as conn:
        t0 = time.perf_counter()
        conn.execute(text(f"DELETE FROM {table}"))  # noqa: S608 - table names are internal constants
        res = conn.execute(sql)
        ms = int((time.perf_counter() - t0) * 1000)

    return res.rowcount, ms


def start_of_week(dt: datetime) -> datetime:
    """Return midnight of the Monday that starts ``dt``'s week.

    Single Python definition of a week; it must match Postgres
    ``DATE_TRUNC('week', ...)`` (ISO weeks, starting on Monday), which the
    aggregate SQL uses to bucket weekly metrics.
    """
    midnight = dt.replace(hour=0, minute=0, second=0, microsecond=0)
    return midnight - timedelta(days=midnight.weekday())


def get_partition_start_date() -> datetime:
    custom_start_date = os.getenv("DAGSTER_METRICS_START_DATE")

    if custom_start_date:
        try:
            return datetime.strptime(custom_start_date, "%Y-%m-%dT%H:%M").replace(
                tzinfo=UTC,
            )
        except ValueError:
            try:
                return datetime.strptime(custom_start_date, "%Y-%m-%d").replace(
                    tzinfo=UTC,
                )
            except ValueError:
                msg = (
                    "Invalid DAGSTER_METRICS_START_DATE format.\n"
                    "Use YYYY-MM-DD or YYYY-MM-DDTHH:MM."
                )
                raise ValueError(msg) from None

    raw_chain_id = os.getenv("CHAIN_ID", "").strip()
    try:
        chain_id = int(raw_chain_id)
    except ValueError:
        msg = (
            f"Invalid CHAIN_ID={raw_chain_id!r}.\n"
            "Set CHAIN_ID to a numeric chain id, or set DAGSTER_METRICS_START_DATE."
        )
        raise ValueError(msg) from None

    try:
        partition_start = METRICS_PARTITION_START[chain_id]

        return datetime.strptime(partition_start, "%Y-%m-%dT%H:%M").replace(
            tzinfo=UTC,
        )

    except KeyError:
        msg = (
            f"Partition start date could not be determined.\n"
            f"- DAGSTER_METRICS_START_DATE not set\n"
            f"- No metrics partition start configured for CHAIN_ID={chain_id}\n\n"
            "Fix:\n"
            "• set DAGSTER_METRICS_START_DATE env var, or\n"
            "• add the chain to METRICS_PARTITION_START."
        )
        raise ValueError(msg) from None

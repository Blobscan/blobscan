import dagster as dg

# A runtime import: Dagster reads the annotations of the functions in this
# module, and the project also runs on Python 3.13.
from sqlalchemy.sql.elements import TextClause  # noqa: TC002

from analytics.defs.helpers import (
    AGGREGATE_ADDRESS_ACTIVITY_ALL_TIME_SQL,
    AGGREGATE_ADDRESS_ALL_TIME_SQL,
    AGGREGATE_ALL_TIME_SQL,
    AGGREGATE_BLOB_HOURLY_SQL,
    AGGREGATE_ETH_PRICE_HOURLY_SQL,
    AGGREGATE_TX_HOURLY_SQL,
    AddressActivityUpdate,
    address_activity_cutoff,
    address_hourly_retention_cutoff,
    build_address_activity_sql,
    build_address_rollup_sql,
    build_address_sql,
    build_aggregate_sql,
    execute_full_refresh,
    execute_metrics_window,
    execute_sql_window,
    get_partition_start_date,
    partition_meta,
    start_of_week,
)
from analytics.defs.resources.postgres import PostgresResource

_start = get_partition_start_date()
_midnight = _start.replace(hour=0, minute=0, second=0, microsecond=0)

_start_dates = {
    "hourly": _start.replace(minute=0, second=0, microsecond=0),
    "daily": _midnight,
    "weekly": start_of_week(_start),
    "monthly": _midnight.replace(day=1),
    "yearly": _midnight.replace(month=1, day=1),
}

hourly_partitions = dg.HourlyPartitionsDefinition(
    start_date=_start_dates["hourly"], fmt="%Y-%m-%dT%H:%M", end_offset=1,
)
daily_partitions = dg.DailyPartitionsDefinition(
    start_date=_start_dates["daily"], fmt="%Y-%m-%d", end_offset=1,
)
weekly_partitions = dg.WeeklyPartitionsDefinition(
    start_date=_start_dates["weekly"],
    fmt="%Y-%m-%d",
    day_offset=1,  # Monday-based weeks, matching start_of_week / DATE_TRUNC('week')
    end_offset=1,
)
monthly_partitions = dg.MonthlyPartitionsDefinition(
    start_date=_start_dates["monthly"], fmt="%Y-%m", end_offset=1,
)
yearly_partitions = dg.TimeWindowPartitionsDefinition(
    start=_start_dates["yearly"],
    cron_schedule="0 0 1 1 *",  # every Jan 1st
    fmt="%Y",
    end_offset=1,
)

_ignore_missing = dg.TimeWindowPartitionMapping(
    allow_nonexistent_upstream_partitions=True,
)

# The partition and the one before it. The churned addresses of a period read
# the address rows of the period before it.
_with_previous = dg.TimeWindowPartitionMapping(
    start_offset=-1, allow_nonexistent_upstream_partitions=True,
)


def _address_dep(
    level: str, partition_mapping: dg.PartitionMapping | None = None,
) -> dg.AssetDep:
    """Return the dependency of a network level on the address metrics of a level.

    Each network level reads the address metrics of the same level for its
    address activity (see docs/specs/network-address-metrics.md and
    docs/adr/0003-network-metrics-read-address-metrics.md). The address assets
    are defined below, so the dependency uses the asset key.
    """
    return dg.AssetDep(
        dg.AssetKey(f"address_{level}_metrics"), partition_mapping=partition_mapping,
    )

# Materialize every partition, the current (in-progress) one too, when its
# upstream partitions are updated. The live schedule refreshes the current
# hourly partition every 10 minutes, so the current partition of each rollup
# level follows in a cascade: hourly -> daily -> weekly/monthly -> yearly.
#
# eager() only targets the latest partition, so in_latest_time_window() is
# removed. .without() requires an exact match with an operand of eager().
rollup_condition = dg.AutomationCondition.eager().without(
    dg.AutomationCondition.in_latest_time_window(),
)


_hourly_activity_sql = build_address_activity_sql(
    "address_hourly_metrics", "hourly_metrics", "hour",
)


@dg.asset(
    # hourly_metrics_job runs address_hourly_metrics and then this asset, so
    # the live and the catch-up schedules update both.
    deps=[_address_dep("hourly")],
    partitions_def=hourly_partitions,
    backfill_policy=dg.BackfillPolicy.multi_run(24 * 7),
    pool="metrics/hourly_metrics",
)
def hourly_metrics(
    context: dg.AssetExecutionContext, postgres: PostgresResource,
) -> dg.MaterializeResult:
    """Aggregate the network metrics of each hour.

    The address activity of an hour reads the address hourly rows of its day
    and of the day before, so it does not wait for address_daily_metrics of
    the day before. address_hourly_metrics keeps only the last 30 days. The
    address activity of the older hours is not calculated again: these hours
    keep the values of their earlier runs.
    """
    (
        (tx_rowcount, tx_query_ms),
        (blob_rowcount, blob_query_ms),
        (eth_price_rowcount, eth_price_query_ms),
        (activity_rowcount, activity_query_ms),
    ) = execute_metrics_window(
        context=context,
        postgres=postgres,
        sqls=[
            AGGREGATE_TX_HOURLY_SQL,
            AGGREGATE_BLOB_HOURLY_SQL,
            AGGREGATE_ETH_PRICE_HOURLY_SQL,
        ],
        table="hourly_metrics",
        activity=AddressActivityUpdate(_hourly_activity_sql, address_activity_cutoff()),
    )

    return dg.MaterializeResult(
        metadata={
            "partition_range": partition_meta(context),
            "rows_affected": dg.MetadataValue.int(tx_rowcount),
            "blob_rows_affected": dg.MetadataValue.int(blob_rowcount),
            "blob_query_ms": dg.MetadataValue.int(blob_query_ms),
            "tx_query_ms": dg.MetadataValue.int(tx_query_ms),
            "eth_price_rows_affected": dg.MetadataValue.int(eth_price_rowcount),
            "eth_price_query_ms": dg.MetadataValue.int(eth_price_query_ms),
            "activity_rows_affected": dg.MetadataValue.int(activity_rowcount),
            "activity_query_ms": dg.MetadataValue.int(activity_query_ms),
            "query_ms": dg.MetadataValue.int(
                tx_query_ms
                + blob_query_ms
                + eth_price_query_ms
                + activity_query_ms,
            ),
        },
    )


_daily_sql = build_aggregate_sql("hourly_metrics", "daily_metrics", "day")
_weekly_sql = build_aggregate_sql("daily_metrics", "weekly_metrics", "week")
_monthly_sql = build_aggregate_sql("daily_metrics", "monthly_metrics", "month")
_yearly_sql = build_aggregate_sql("monthly_metrics", "yearly_metrics", "year")

_daily_activity_sql = build_address_activity_sql(
    "address_daily_metrics", "daily_metrics", "day",
)
_weekly_activity_sql = build_address_activity_sql(
    "address_weekly_metrics", "weekly_metrics", "week",
)
_monthly_activity_sql = build_address_activity_sql(
    "address_monthly_metrics", "monthly_metrics", "month",
)
_yearly_activity_sql = build_address_activity_sql(
    "address_yearly_metrics", "yearly_metrics", "year",
)


def _materialize_network_level(
    context: dg.AssetExecutionContext,
    postgres: PostgresResource,
    sql: TextClause,
    activity_sql: TextClause,
    table: str,
) -> dg.MaterializeResult:
    (rowcount, ms), (activity_rowcount, activity_ms) = execute_metrics_window(
        context=context,
        postgres=postgres,
        sqls=[sql],
        table=table,
        activity=AddressActivityUpdate(activity_sql),
    )
    return dg.MaterializeResult(
        metadata={
            "partition_range": partition_meta(context),
            "rows_affected": dg.MetadataValue.int(rowcount),
            "activity_rows_affected": dg.MetadataValue.int(activity_rowcount),
            "activity_query_ms": dg.MetadataValue.int(activity_ms),
            "query_ms": dg.MetadataValue.int(ms + activity_ms),
        },
    )


@dg.asset(
    deps=[
        dg.AssetDep(hourly_metrics, partition_mapping=_ignore_missing),
        _address_dep("daily", _with_previous),
    ],
    partitions_def=daily_partitions,
    automation_condition=rollup_condition,
    backfill_policy=dg.BackfillPolicy.multi_run(30),
    pool="metrics/daily_metrics",
)
def daily_metrics(
    context: dg.AssetExecutionContext, postgres: PostgresResource,
) -> dg.MaterializeResult:
    return _materialize_network_level(
        context, postgres, _daily_sql, _daily_activity_sql, "daily_metrics",
    )


@dg.asset(
    deps=[
        dg.AssetDep(daily_metrics, partition_mapping=_ignore_missing),
        _address_dep("weekly", _with_previous),
    ],
    partitions_def=weekly_partitions,
    automation_condition=rollup_condition,
    backfill_policy=dg.BackfillPolicy.multi_run(30),
    pool="metrics/weekly_metrics",
)
def weekly_metrics(
    context: dg.AssetExecutionContext, postgres: PostgresResource,
) -> dg.MaterializeResult:
    return _materialize_network_level(
        context, postgres, _weekly_sql, _weekly_activity_sql, "weekly_metrics",
    )


@dg.asset(
    deps=[
        dg.AssetDep(daily_metrics, partition_mapping=_ignore_missing),
        _address_dep("monthly", _with_previous),
    ],
    partitions_def=monthly_partitions,
    automation_condition=rollup_condition,
    backfill_policy=dg.BackfillPolicy.multi_run(12),
    pool="metrics/monthly_metrics",
)
def monthly_metrics(
    context: dg.AssetExecutionContext, postgres: PostgresResource,
) -> dg.MaterializeResult:
    return _materialize_network_level(
        context, postgres, _monthly_sql, _monthly_activity_sql, "monthly_metrics",
    )


@dg.asset(
    deps=[
        dg.AssetDep(monthly_metrics, partition_mapping=_ignore_missing),
        _address_dep("yearly", _with_previous),
    ],
    partitions_def=yearly_partitions,
    automation_condition=rollup_condition,
    pool="metrics/yearly_metrics",
)
def yearly_metrics(
    context: dg.AssetExecutionContext, postgres: PostgresResource,
) -> dg.MaterializeResult:
    return _materialize_network_level(
        context, postgres, _yearly_sql, _yearly_activity_sql, "yearly_metrics",
    )


@dg.asset(
    deps=[
        hourly_metrics,
        daily_metrics,
        weekly_metrics,
        monthly_metrics,
        yearly_metrics,
        # The address activity reads the address all-time rows and the daily
        # rows after them.
        dg.AssetKey("address_all_time_metrics"),
        dg.AssetKey("address_daily_metrics"),
    ],
    pool="metrics/all_time_metrics",
)
def all_time_metrics(postgres: PostgresResource) -> dg.MaterializeResult:
    rowcount, ms = execute_full_refresh(
        postgres=postgres,
        sql=AGGREGATE_ALL_TIME_SQL,
        table="all_time_metrics",
        after_sql=AGGREGATE_ADDRESS_ACTIVITY_ALL_TIME_SQL,
    )

    return dg.MaterializeResult(
        metadata={
            "rows_affected": dg.MetadataValue.int(rowcount),
            "query_ms": dg.MetadataValue.int(ms),
        },
    )


# ---------------------------------------------------------------------------
# Address metrics (see docs/specs/address-metrics.md)
# ---------------------------------------------------------------------------

_address_hourly_sql = build_address_sql("address_hourly_metrics", "hour")
_address_daily_sql = build_address_sql("address_daily_metrics", "day")


@dg.asset(
    # hourly_metrics_job runs this asset and then hourly_metrics, so the live
    # and the catch-up schedules update both. hourly_metrics reads it (see
    # docs/adr/0003-network-metrics-read-address-metrics.md).
    partitions_def=hourly_partitions,
    backfill_policy=dg.BackfillPolicy.multi_run(24 * 7),
    pool="metrics/address_hourly_metrics",
)
def address_hourly_metrics(
    context: dg.AssetExecutionContext, postgres: PostgresResource,
) -> dg.MaterializeResult:
    """Aggregate the metrics of each address per hour, for the last 30 days.

    A cleanup schedule deletes older rows. Thus a partition older than the
    retention does nothing, so that a backfill does not do work that the
    cleanup then deletes. A partition range is cut at the retention limit.
    """
    window = context.partition_time_window
    cutoff = address_hourly_retention_cutoff()

    if window.end <= cutoff:
        context.log.warning(
            "Skipped %s: address_hourly_metrics keeps only the hours after %s.",
            partition_meta(context),
            cutoff.isoformat(),
        )
        return dg.MaterializeResult(
            metadata={
                "partition_range": partition_meta(context),
                "skipped": dg.MetadataValue.bool(True),
            },
        )

    rowcount, ms = execute_sql_window(
        context=context,
        postgres=postgres,
        sql=_address_hourly_sql,
        table="address_hourly_metrics",
        window=(max(window.start, cutoff), window.end),
    )

    return dg.MaterializeResult(
        metadata={
            "partition_range": partition_meta(context),
            "skipped": dg.MetadataValue.bool(False),
            "rows_affected": dg.MetadataValue.int(rowcount),
            "query_ms": dg.MetadataValue.int(ms),
        },
    )


@dg.asset(
    # The asset reads the raw tables, not address_hourly_metrics, so it can
    # aggregate days older than the hourly retention. The dependency only
    # makes the current day follow each hourly update.
    deps=[dg.AssetDep(address_hourly_metrics, partition_mapping=_ignore_missing)],
    partitions_def=daily_partitions,
    automation_condition=rollup_condition,
    backfill_policy=dg.BackfillPolicy.multi_run(30),
    pool="metrics/address_daily_metrics",
)
def address_daily_metrics(
    context: dg.AssetExecutionContext, postgres: PostgresResource,
) -> dg.MaterializeResult:
    rowcount, ms = execute_sql_window(
        context=context,
        postgres=postgres,
        sql=_address_daily_sql,
        table="address_daily_metrics",
    )

    return dg.MaterializeResult(
        metadata={
            "partition_range": partition_meta(context),
            "rows_affected": dg.MetadataValue.int(rowcount),
            "query_ms": dg.MetadataValue.int(ms),
        },
    )


_address_weekly_sql = build_address_rollup_sql(
    "address_daily_metrics", "address_weekly_metrics", "week",
)
_address_monthly_sql = build_address_rollup_sql(
    "address_daily_metrics", "address_monthly_metrics", "month",
)
_address_yearly_sql = build_address_rollup_sql(
    "address_monthly_metrics", "address_yearly_metrics", "year",
)


def _materialize_address_rollup(
    context: dg.AssetExecutionContext,
    postgres: PostgresResource,
    sql: TextClause,
    table: str,
) -> dg.MaterializeResult:
    rowcount, ms = execute_sql_window(
        context=context, postgres=postgres, sql=sql, table=table,
    )

    return dg.MaterializeResult(
        metadata={
            "partition_range": partition_meta(context),
            "rows_affected": dg.MetadataValue.int(rowcount),
            "query_ms": dg.MetadataValue.int(ms),
        },
    )


# The weekly, monthly and yearly levels follow the network levels: each
# partition, the current one too, runs again when one of its upstream
# partitions is updated. Thus a re-run of an old day also updates its week,
# its month and its year.
@dg.asset(
    deps=[dg.AssetDep(address_daily_metrics, partition_mapping=_ignore_missing)],
    partitions_def=weekly_partitions,
    automation_condition=rollup_condition,
    backfill_policy=dg.BackfillPolicy.multi_run(30),
    pool="metrics/address_weekly_metrics",
)
def address_weekly_metrics(
    context: dg.AssetExecutionContext, postgres: PostgresResource,
) -> dg.MaterializeResult:
    return _materialize_address_rollup(
        context, postgres, _address_weekly_sql, "address_weekly_metrics",
    )


@dg.asset(
    deps=[dg.AssetDep(address_daily_metrics, partition_mapping=_ignore_missing)],
    partitions_def=monthly_partitions,
    automation_condition=rollup_condition,
    backfill_policy=dg.BackfillPolicy.multi_run(12),
    pool="metrics/address_monthly_metrics",
)
def address_monthly_metrics(
    context: dg.AssetExecutionContext, postgres: PostgresResource,
) -> dg.MaterializeResult:
    return _materialize_address_rollup(
        context, postgres, _address_monthly_sql, "address_monthly_metrics",
    )


@dg.asset(
    deps=[dg.AssetDep(address_monthly_metrics, partition_mapping=_ignore_missing)],
    partitions_def=yearly_partitions,
    automation_condition=rollup_condition,
    pool="metrics/address_yearly_metrics",
)
def address_yearly_metrics(
    context: dg.AssetExecutionContext, postgres: PostgresResource,
) -> dg.MaterializeResult:
    return _materialize_address_rollup(
        context, postgres, _address_yearly_sql, "address_yearly_metrics",
    )


# Run after an update of a closed period only: a day, a month or a year that
# is not the current one. For example, after a day closes (the catch-up
# schedule updates its last hours), after its month or its year closes, and
# after a re-run of an older period. The updates of the current periods do not
# change the all-time rows.
closed_period_updated_condition = (
    dg.AutomationCondition.any_deps_match(
        dg.AutomationCondition.newly_updated()
        & ~dg.AutomationCondition.in_latest_time_window(),
    ).since_last_handled()
    & ~dg.AutomationCondition.any_deps_in_progress()
    & ~dg.AutomationCondition.in_progress()
).with_label("closed_period_updated")


@dg.asset(
    # The SQL reads the closed years, the closed months of the current year
    # and the closed days of the current month (see
    # aggregate_address_all_time.sql).
    deps=[address_daily_metrics, address_monthly_metrics, address_yearly_metrics],
    automation_condition=closed_period_updated_condition,
    pool="metrics/address_all_time_metrics",
)
def address_all_time_metrics(postgres: PostgresResource) -> dg.MaterializeResult:
    rowcount, ms = execute_full_refresh(
        postgres=postgres,
        sql=AGGREGATE_ADDRESS_ALL_TIME_SQL,
        table="address_all_time_metrics",
    )

    return dg.MaterializeResult(
        metadata={
            "rows_affected": dg.MetadataValue.int(rowcount),
            "query_ms": dg.MetadataValue.int(ms),
        },
    )

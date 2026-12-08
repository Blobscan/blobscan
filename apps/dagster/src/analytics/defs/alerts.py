from __future__ import annotations

import json
import os
import re
import time
import urllib.parse
import urllib.request
from collections import Counter
from typing import TYPE_CHECKING

import dagster as dg

# Not exported from the top-level dagster package (1.13); the instance's
# get_backfills() API takes them as-is.
from dagster._core.execution.backfill import (
    BulkActionsFilter,
    BulkActionStatus,
    PartitionBackfill,
)
from dagster._core.storage.asset_check_execution_record import (
    AssetCheckExecutionRecordStatus,
)

from analytics.defs.assets import hourly_metrics, hourly_partitions
from analytics.defs.checks import CONSISTENCY_CHECK_KEYS, METRICS_CHECK_KEYS

if TYPE_CHECKING:
    import logging
    from collections.abc import Mapping, Sequence

    from dagster._core.storage.asset_check_execution_record import (
        AssetCheckExecutionRecord,
    )
    from dagster._core.storage.dagster_run import RunRecord

# hourly_metrics is refreshed every 10 minutes by the live schedule, so not
# being updated for this long means the pipeline is stuck.
HOURLY_METRICS_STALE_AFTER_SECONDS = 30 * 60

_WEBHOOK_TIMEOUT_SECONDS = 10

# Terminal backfill states worth a page. CANCELED is left out: a person did it.
# FAILED is the backfill itself erroring out (e.g. its code location failing to
# load), which also cancels its queued runs: no run fails, so
# metrics_run_failure_alert never sees it.
BACKFILL_FAILURE_STATUSES = (
    BulkActionStatus.FAILED,
    BulkActionStatus.COMPLETED_FAILED,
)
_BACKFILLS_PER_EVALUATION = 50

_PLANNED = AssetCheckExecutionRecordStatus.PLANNED

# A run that keeps the metrics current (a live or catch-up schedule run, or a
# Declarative Automation run) waiting this long in the queue is stuck behind
# something: the live schedule runs every 10 minutes.
QUEUED_RUN_ALERT_AFTER_SECONDS = 20 * 60
_QUEUED_RUNS_PER_EVALUATION = 1000
_AUTOMATION_TAG = "dagster/from_automation_condition"
_BACKFILL_TAG = "dagster/backfill"


# ntfy priority for the Slack shortcode an alert starts with. ntfy renders the
# shortcode itself as an emoji when it is sent as a tag.
_NTFY_PRIORITIES = {
    "rotating_light": 4,  # failed run or backfill
    "warning": 3,  # stale metrics, failed check
    "arrows_counterclockwise": 2,  # late data re-aggregated
    "white_check_mark": 2,  # recovered
}
_NTFY_DEFAULT_PRIORITY = 3
_SHORTCODE = re.compile(r"^:([a-z0-9_+-]+):\s*")


def _post_json(
    url: str,
    payload: dict,
    logger: logging.Logger | dg.DagsterLogManager,
    headers: dict[str, str] | None = None,
) -> None:
    """POST ``payload`` as JSON. Errors are logged, never raised."""
    try:
        # Request() raises ValueError for a malformed URL (e.g. no scheme)
        request = urllib.request.Request(  # noqa: S310 - URL comes from deployment config
            url,
            data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json", **(headers or {})},
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=_WEBHOOK_TIMEOUT_SECONDS):  # noqa: S310
            pass
    except (OSError, ValueError):
        # The host only: a webhook URL can carry its token in the path
        host = urllib.parse.urlsplit(url).netloc
        logger.exception("Failed to deliver alert to %s", host)


def ui_url(path: str = "") -> str | None:
    """Return the Dagster UI URL of ``path``, or None without DAGSTER_UI_URL.

    ``path`` is a UI route such as ``/runs/<run_id>``.
    """
    base = os.getenv("DAGSTER_UI_URL", "").rstrip("/")
    return f"{base}{path}" if base else None


def asset_path(asset_key: dg.AssetKey) -> str:
    """Return the UI route of an asset."""
    return "/assets/" + "/".join(urllib.parse.quote(p, safe="") for p in asset_key.path)


def ntfy_payload(
    text: str,
    topic: str,
    title: str,
    click: str | None = None,
) -> dict:
    """Build an ntfy JSON publish body from a Slack-style alert ``text``.

    A leading ``:shortcode:`` becomes the ntfy tag (shown as an emoji) and
    sets the priority; it is removed from the message. ``click`` is the URL
    opened when the notification is tapped.
    """
    match = _SHORTCODE.match(text)
    payload: dict = {"topic": topic, "title": title, "message": text}
    if click:
        payload["click"] = click
    if match is None:
        payload["priority"] = _NTFY_DEFAULT_PRIORITY
        return payload
    shortcode: str = match.group(1)
    payload["message"] = text[match.end():]
    payload["priority"] = _NTFY_PRIORITIES.get(shortcode, _NTFY_DEFAULT_PRIORITY)
    payload["tags"] = [shortcode]
    return payload


def send_alert(
    text: str,
    log: logging.Logger | dg.DagsterLogManager | None = None,
    ui_path: str = "",
) -> None:
    """Send ``text`` to every configured alert destination.

    - DAGSTER_ALERT_WEBHOOK_URL: a Slack-compatible ``{"text": ...}`` payload.
    - NTFY_URL and NTFY_TOKEN: an ntfy publish to NTFY_TOPIC (default
      ``blobscan-dagster``) titled NTFY_TITLE (default ``Dagster``). With
      DAGSTER_UI_URL, tapping the notification opens ``ui_path`` there (the
      UI's home without a path).

    Always logs the alert. Delivery errors are logged and never raised, so a
    broken destination doesn't break the sensor that reports the problem, nor
    the other destination.
    """
    logger = log or dg.get_dagster_logger()
    logger.warning(text)

    if url := os.getenv("DAGSTER_ALERT_WEBHOOK_URL"):
        _post_json(url, {"text": text}, logger)

    ntfy_url = os.getenv("NTFY_URL")
    ntfy_token = os.getenv("NTFY_TOKEN")
    if ntfy_url and ntfy_token:
        _post_json(
            ntfy_url,
            ntfy_payload(
                text,
                topic=os.getenv("NTFY_TOPIC") or "blobscan-dagster",
                title=os.getenv("NTFY_TITLE") or "Dagster",
                click=ui_url(ui_path),
            ),
            logger,
            headers={"Authorization": f"Bearer {ntfy_token}"},
        )


@dg.run_failure_sensor(
    name="metrics_run_failure_alert",
    default_status=dg.DefaultSensorStatus.RUNNING,
)
def metrics_run_failure_alert(context: dg.RunFailureSensorContext):
    run = context.dagster_run
    partition = run.tags.get("dagster/partition")
    message = context.failure_event.message or "unknown error"
    send_alert(
        f":rotating_light: Dagster run failed: job `{run.job_name}`"
        + (f", partition `{partition}`" if partition else "")
        + f", run `{run.run_id}`\n{message}",
        context.log,
        ui_path=f"/runs/{run.run_id}",
    )


def last_live_update(instance: dg.DagsterInstance, now: float) -> float | None:
    """Return the time of the latest live update of hourly_metrics.

    Only the current and the previous hour partitions count. A backfill of
    older partitions does not show that the live schedule is running.
    """
    current_hour = hourly_partitions.get_partition_key_for_timestamp(now)
    previous_hour = hourly_partitions.get_partition_key_for_timestamp(
        now - 60 * 60,
    )
    result = instance.fetch_materializations(
        dg.AssetRecordsFilter(
            asset_key=hourly_metrics.key,
            asset_partitions=[current_hour, previous_hour],
        ),
        limit=1,
    )
    return result.records[0].timestamp if result.records else None


# Stopped by default, the same as the live schedules: enable it after them,
# or it alerts before the first live run.
@dg.sensor(
    name="hourly_metrics_staleness_alert",
    minimum_interval_seconds=5 * 60,
    default_status=dg.DefaultSensorStatus.STOPPED,
)
def hourly_metrics_staleness_alert(context: dg.SensorEvaluationContext):
    """Alert once when hourly_metrics goes stale, and once when it recovers.

    The cursor stores whether we're currently in a stale episode, so the
    alert isn't repeated on every evaluation.
    """
    last_update = last_live_update(context.instance, time.time())
    is_stale = (
        last_update is None
        or time.time() - last_update > HOURLY_METRICS_STALE_AFTER_SECONDS
    )
    was_stale = context.cursor == "stale"

    if is_stale and not was_stale:
        age = (
            f"{int((time.time() - last_update) // 60)} minutes ago"
            if last_update is not None
            else "never"
        )
        send_alert(
            f":warning: `hourly_metrics` is stale: last updated {age}.",
            context.log,
            ui_path=asset_path(hourly_metrics.key),
        )
    elif was_stale and not is_stale:
        send_alert(
            ":white_check_mark: `hourly_metrics` is updating again.",
            context.log,
            ui_path=asset_path(hourly_metrics.key),
        )

    context.update_cursor("stale" if is_stale else "fresh")
    return dg.SkipReason("stale" if is_stale else "fresh")


def backfill_end_time(backfill: PartitionBackfill) -> float:
    return backfill.backfill_end_timestamp or backfill.backfill_timestamp


@dg.sensor(
    name="backfill_failure_alert",
    minimum_interval_seconds=60,
    default_status=dg.DefaultSensorStatus.RUNNING,
)
def backfill_failure_alert(context: dg.SensorEvaluationContext):
    """Alert once per backfill that ends FAILED or COMPLETED_FAILED.

    The cursor is the end time of the newest backfill already reported. The
    first evaluation only sets it, so turning the sensor on doesn't report old
    backfills.
    """
    backfills = context.instance.get_backfills(
        filters=BulkActionsFilter(statuses=list(BACKFILL_FAILURE_STATUSES)),
        limit=_BACKFILLS_PER_EVALUATION,
    )
    if context.cursor is None:
        newest = max(map(backfill_end_time, backfills), default=time.time())
        context.update_cursor(str(newest))
        return dg.SkipReason("cursor initialized")

    reported_until = float(context.cursor)
    new_failures = sorted(
        (b for b in backfills if backfill_end_time(b) > reported_until),
        key=backfill_end_time,
    )
    for backfill in new_failures:
        error = backfill.error.message.strip() if backfill.error else None
        send_alert(
            f":rotating_light: Dagster backfill `{backfill.backfill_id}` "
            f"ended {backfill.status.value}"
            + (f": {backfill.title}" if backfill.title else "")
            + (f"\n{error}" if error else ""),
            context.log,
            ui_path=f"/runs/b/{backfill.backfill_id}",
        )
        reported_until = backfill_end_time(backfill)

    context.update_cursor(str(reported_until))
    return dg.SkipReason(f"{len(new_failures)} failed backfill(s) reported")


def is_live_run(tags: Mapping[str, str]) -> bool:
    """Whether a run keeps the metrics current, as opposed to a backfill's.

    Declarative Automation launches its runs as backfills too, so they carry
    the backfill tag; they are told apart by the automation tag.
    """
    return _BACKFILL_TAG not in tags or _AUTOMATION_TAG in tags


def _run_origin(tags: Mapping[str, str]) -> str:
    if _AUTOMATION_TAG in tags:
        return "automation"
    return "schedule" if "dagster/schedule_name" in tags else "other"


def _minutes(seconds: float) -> int:
    return int(seconds // 60)


def describe_queue_backlog(
    waiting: Sequence[RunRecord], backfills: Sequence[PartitionBackfill], now: float,
) -> str:
    """Describe the live runs stuck in the queue and the backfills holding it."""
    oldest = min(r.create_timestamp.timestamp() for r in waiting)
    origins = Counter(_run_origin(r.dagster_run.tags) for r in waiting)
    text = (
        f":warning: {len(waiting)} run(s) that keep the metrics current have"
        f" waited in the queue for up to {_minutes(now - oldest)} minutes ("
        + ", ".join(f"{origin}: {n}" for origin, n in sorted(origins.items()))
        + ")."
    )
    if backfills:
        text += "\nHeld by " + ", ".join(
            f"backfill `{b.backfill_id}` (started"
            f" {_minutes(now - b.backfill_timestamp)} minutes ago)"
            for b in backfills
        )
        text += ". They start when it frees its slots, or if it is canceled."
    return text


# Running by default: without live schedules or automation there are no runs
# to wait, so it cannot alert before they are enabled.
@dg.sensor(
    name="run_queue_backlog_alert",
    minimum_interval_seconds=5 * 60,
    default_status=dg.DefaultSensorStatus.RUNNING,
)
def run_queue_backlog_alert(context: dg.SensorEvaluationContext):
    """Alert once when live runs pile up behind a backfill, once when they clear.

    A backfill can hold every run and pool slot a metrics table has, so the
    live schedule and automation runs of that table wait in the queue until
    it ends, and the metrics stop being current. The cursor stores whether
    we're currently in a backlog episode.
    """
    now = time.time()
    queued = context.instance.get_run_records(
        filters=dg.RunsFilter(statuses=[dg.DagsterRunStatus.QUEUED]),
        limit=_QUEUED_RUNS_PER_EVALUATION,
    )
    waiting = [
        r for r in queued
        if is_live_run(r.dagster_run.tags)
        and now - r.create_timestamp.timestamp() > QUEUED_RUN_ALERT_AFTER_SECONDS
    ]
    in_backlog = bool(waiting)
    was_in_backlog = context.cursor == "backlog"

    if in_backlog and not was_in_backlog:
        backfills = [
            b for b in context.instance.get_backfills(
                filters=BulkActionsFilter(statuses=[BulkActionStatus.REQUESTED]),
                limit=_BACKFILLS_PER_EVALUATION,
            )
            if _AUTOMATION_TAG not in b.tags
        ]
        send_alert(
            describe_queue_backlog(waiting, backfills, now),
            context.log,
            ui_path=f"/runs/b/{backfills[0].backfill_id}" if backfills else "/runs",
        )
    elif was_in_backlog and not in_backlog:
        send_alert(
            ":white_check_mark: The run queue is moving again: no run that keeps"
            " the metrics current has waited more than"
            f" {_minutes(QUEUED_RUN_ALERT_AFTER_SECONDS)} minutes.",
            context.log,
            ui_path="/runs",
        )

    context.update_cursor("backlog" if in_backlog else "clear")
    return dg.SkipReason(f"{len(waiting)} live run(s) waiting too long")


def check_description(record: AssetCheckExecutionRecord) -> str | None:
    """Return the description of the evaluation of ``record``, if any."""
    event = record.event.dagster_event if record.event else None
    # A record that is not PLANNED always has an ASSET_CHECK_EVALUATION event
    if event is None or record.status == _PLANNED:
        return None
    return event.asset_check_evaluation_data.description


def backfill_in_progress(instance: dg.DagsterInstance) -> bool:
    return bool(
        instance.get_backfills(
            filters=BulkActionsFilter(statuses=[BulkActionStatus.REQUESTED]),
            limit=1,
        ),
    )


# Stopped by default, like hourly_metrics_staleness_alert: before the live
# schedules run and the initial backfill completes, the checks fail.
@dg.sensor(
    name="metrics_check_alert",
    minimum_interval_seconds=60,
    default_status=dg.DefaultSensorStatus.STOPPED,
)
def metrics_check_alert(context: dg.SensorEvaluationContext):
    """Alert once when a metrics check fails, and once when it passes again.

    The cursor stores the last reported state of each check (JSON). A check
    that already fails when the sensor starts is reported. While a backfill is
    in progress, new failures of the consistency checks are not reported yet:
    a backfill rewrites the metrics level by level, so the levels can differ
    until it completes. They are reported after it, if they still fail.
    """
    reported: dict[str, str] = json.loads(context.cursor) if context.cursor else {}
    storage = context.instance.event_log_storage
    records = storage.get_latest_asset_check_execution_by_key(list(METRICS_CHECK_KEYS))
    defer_consistency = backfill_in_progress(context.instance)

    alerts = 0
    for key in METRICS_CHECK_KEYS:
        record = records.get(key)
        # PLANNED: still running, or its run failed (metrics_run_failure_alert
        # reports that)
        if record is None or record.status == _PLANNED:
            continue
        name = key.to_user_string()
        failed = record.status == AssetCheckExecutionRecordStatus.FAILED
        was_failed = reported.get(name) == "failed"

        if failed and not was_failed:
            if defer_consistency and key in CONSISTENCY_CHECK_KEYS:
                continue
            description = check_description(record)
            send_alert(
                f":warning: Dagster check `{name}` failed"
                + (f"\n{description}" if description else ""),
                context.log,
                ui_path=asset_path(key.asset_key) + "?view=checks",
            )
            alerts += 1
        elif was_failed and not failed:
            send_alert(
                f":white_check_mark: Dagster check `{name}` passes again.",
                context.log,
                ui_path=asset_path(key.asset_key) + "?view=checks",
            )
            alerts += 1
        reported[name] = "failed" if failed else "passed"

    context.update_cursor(json.dumps(reported, sort_keys=True))
    return dg.SkipReason(f"{alerts} check alert(s) sent")

from __future__ import annotations

import json
import time
from datetime import UTC, datetime
from types import SimpleNamespace
from typing import Self
from unittest.mock import patch

import dagster as dg
import pytest
from dagster._core.storage.asset_check_execution_record import (
    AssetCheckExecutionRecordStatus,
)

from analytics.defs.alerts import (
    BACKFILL_FAILURE_STATUSES,
    HOURLY_METRICS_STALE_AFTER_SECONDS,
    QUEUED_RUN_ALERT_AFTER_SECONDS,
    BulkActionStatus,
    asset_path,
    backfill_failure_alert,
    backfill_in_progress,
    check_description,
    hourly_metrics_staleness_alert,
    is_live_run,
    last_live_update,
    metrics_run_failure_alert,
    ntfy_payload,
    run_queue_backlog_alert,
    send_alert,
    ui_url,
)
from analytics.defs.assets import hourly_metrics


class TestSendAlert:
    def test_posts_slack_compatible_payload(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.setenv("DAGSTER_ALERT_WEBHOOK_URL", "https://hooks.example/x")
        with patch("analytics.defs.alerts.urllib.request.urlopen") as urlopen:
            send_alert("boom")

        request = urlopen.call_args.args[0]
        assert request.full_url == "https://hooks.example/x"
        assert json.loads(request.data) == {"text": "boom"}

    def test_does_not_post_without_webhook(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.delenv("DAGSTER_ALERT_WEBHOOK_URL", raising=False)
        with patch("analytics.defs.alerts.urllib.request.urlopen") as urlopen:
            send_alert("boom")

        urlopen.assert_not_called()

    def test_delivery_errors_are_not_raised(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.setenv("DAGSTER_ALERT_WEBHOOK_URL", "https://hooks.example/x")
        with patch(
            "analytics.defs.alerts.urllib.request.urlopen",
            side_effect=OSError("down"),
        ):
            send_alert("boom")

    def test_malformed_webhook_url_is_not_raised(
        self, monkeypatch: pytest.MonkeyPatch,
    ):
        # No scheme: urllib.request.Request raises ValueError
        monkeypatch.setenv("DAGSTER_ALERT_WEBHOOK_URL", "hooks.example/x")
        send_alert("boom")


class TestNtfy:
    @pytest.fixture(autouse=True)
    def _env(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.delenv("DAGSTER_ALERT_WEBHOOK_URL", raising=False)
        monkeypatch.setenv("NTFY_URL", "https://ntfy.example")
        monkeypatch.setenv("NTFY_TOKEN", "tk_test")
        monkeypatch.delenv("NTFY_TOPIC", raising=False)
        monkeypatch.delenv("NTFY_TITLE", raising=False)
        monkeypatch.delenv("DAGSTER_UI_URL", raising=False)

    def test_posts_ntfy_publish_with_token(self):
        with patch("analytics.defs.alerts.urllib.request.urlopen") as urlopen:
            send_alert(":rotating_light: Dagster run failed")

        request = urlopen.call_args.args[0]
        assert request.full_url == "https://ntfy.example"
        assert request.get_header("Authorization") == "Bearer tk_test"
        assert json.loads(request.data) == {
            "topic": "blobscan-dagster",
            "title": "Dagster",
            "message": "Dagster run failed",
            "priority": 4,
            "tags": ["rotating_light"],
        }

    def test_topic_and_title_from_env(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.setenv("NTFY_TOPIC", "other")
        monkeypatch.setenv("NTFY_TITLE", "Dagster mainnet")
        with patch("analytics.defs.alerts.urllib.request.urlopen") as urlopen:
            send_alert("boom")

        payload = json.loads(urlopen.call_args.args[0].data)
        assert (payload["topic"], payload["title"]) == ("other", "Dagster mainnet")

    def test_no_post_without_token(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.delenv("NTFY_TOKEN")
        with patch("analytics.defs.alerts.urllib.request.urlopen") as urlopen:
            send_alert("boom")

        urlopen.assert_not_called()

    def test_both_destinations_and_one_failing(self, monkeypatch: pytest.MonkeyPatch):
        # The Slack webhook failing must not stop the ntfy delivery
        monkeypatch.setenv("DAGSTER_ALERT_WEBHOOK_URL", "https://hooks.example/x")
        with patch(
            "analytics.defs.alerts.urllib.request.urlopen",
            side_effect=[OSError("down"), _Response()],
        ) as urlopen:
            send_alert("boom")

        urls = [c.args[0].full_url for c in urlopen.call_args_list]
        assert urls == ["https://hooks.example/x", "https://ntfy.example"]

    def test_click_opens_the_ui_path(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.setenv("DAGSTER_UI_URL", "http://dagster.example/")
        with patch("analytics.defs.alerts.urllib.request.urlopen") as urlopen:
            send_alert("boom", ui_path="/runs/abc")

        payload = json.loads(urlopen.call_args.args[0].data)
        assert payload["click"] == "http://dagster.example/runs/abc"

    def test_click_opens_the_ui_home_without_path(
        self, monkeypatch: pytest.MonkeyPatch,
    ):
        monkeypatch.setenv("DAGSTER_UI_URL", "http://dagster.example")
        with patch("analytics.defs.alerts.urllib.request.urlopen") as urlopen:
            send_alert("boom")

        payload = json.loads(urlopen.call_args.args[0].data)
        assert payload["click"] == "http://dagster.example"

    def test_no_click_without_ui_url(self):
        with patch("analytics.defs.alerts.urllib.request.urlopen") as urlopen:
            send_alert("boom", ui_path="/runs/abc")

        assert "click" not in json.loads(urlopen.call_args.args[0].data)


class TestUiLinks:
    def test_ui_url_none_without_env(self, monkeypatch: pytest.MonkeyPatch):
        monkeypatch.delenv("DAGSTER_UI_URL", raising=False)
        assert ui_url("/runs/abc") is None

    def test_asset_path(self):
        assert asset_path(hourly_metrics.key) == "/assets/hourly_metrics"
        assert asset_path(dg.AssetKey(["a", "b c"])) == "/assets/a/b%20c"


class _Response:
    """What urlopen returns: a context manager."""

    def __enter__(self) -> Self:
        return self

    def __exit__(self, *_: object) -> bool:
        return False


class TestNtfyPayload:
    @pytest.mark.parametrize(
        ("text", "priority", "tags", "message"),
        [
            (":warning: stale", 3, ["warning"], "stale"),
            (":white_check_mark: ok again", 2, ["white_check_mark"], "ok again"),
            (":arrows_counterclockwise: re-aggregating", 2,
             ["arrows_counterclockwise"], "re-aggregating"),
            (":unknown_code: x", 3, ["unknown_code"], "x"),
            ("plain text", 3, None, "plain text"),
        ],
    )
    def test_shortcode_sets_priority_and_tag(
        self, text: str, priority: int, tags: list[str] | None, message: str,
    ):
        payload = ntfy_payload(text, topic="t", title="T")
        assert payload["priority"] == priority
        assert payload.get("tags") == tags
        assert payload["message"] == message


class TestLastLiveUpdate:
    _NOW = datetime(2024, 6, 1, 10, 20, tzinfo=UTC).timestamp()

    def _materialize(self, instance: dg.DagsterInstance, partition: str) -> None:
        instance.report_runless_asset_event(
            dg.AssetMaterialization(asset_key=hourly_metrics.key, partition=partition),
        )

    def test_none_when_never_materialized(self):
        instance = dg.DagsterInstance.ephemeral()
        assert last_live_update(instance, self._NOW) is None

    def test_ignores_older_partitions(self):
        # A backfill of old partitions must not count as a live update
        instance = dg.DagsterInstance.ephemeral()
        self._materialize(instance, "2024-05-01T00:00")
        assert last_live_update(instance, self._NOW) is None

    @pytest.mark.parametrize("partition", ["2024-06-01T10:00", "2024-06-01T09:00"])
    def test_counts_current_and_previous_hour(self, partition: str):
        instance = dg.DagsterInstance.ephemeral()
        self._materialize(instance, partition)
        assert last_live_update(instance, self._NOW) is not None


class TestHourlyMetricsStalenessAlert:
    def _evaluate(self, last_update: float | None, cursor: str | None):
        instance = dg.DagsterInstance.ephemeral()
        context = dg.build_sensor_context(instance=instance, cursor=cursor)
        with (
            patch(
                "analytics.defs.alerts.last_live_update",
                return_value=last_update,
            ),
            patch("analytics.defs.alerts.send_alert") as alert,
        ):
            hourly_metrics_staleness_alert(context)
        return alert, context.cursor

    def test_is_stopped_by_default(self):
        # Same as the live schedules, so it doesn't alert before they run
        assert (
            hourly_metrics_staleness_alert.default_status
            == dg.DefaultSensorStatus.STOPPED
        )

    def test_alerts_when_becoming_stale(self):
        stale = time.time() - HOURLY_METRICS_STALE_AFTER_SECONDS - 60
        alert, cursor = self._evaluate(stale, cursor="fresh")
        alert.assert_called_once()
        assert "stale" in alert.call_args.args[0]
        assert alert.call_args.kwargs["ui_path"] == "/assets/hourly_metrics"
        assert cursor == "stale"

    def test_alerts_when_never_materialized(self):
        alert, cursor = self._evaluate(None, cursor=None)
        alert.assert_called_once()
        assert cursor == "stale"

    def test_does_not_repeat_alert_while_stale(self):
        stale = time.time() - HOURLY_METRICS_STALE_AFTER_SECONDS - 60
        alert, cursor = self._evaluate(stale, cursor="stale")
        alert.assert_not_called()
        assert cursor == "stale"

    def test_alerts_on_recovery(self):
        alert, cursor = self._evaluate(time.time() - 60, cursor="stale")
        alert.assert_called_once()
        assert "updating again" in alert.call_args.args[0]
        assert alert.call_args.kwargs["ui_path"] == "/assets/hourly_metrics"
        assert cursor == "fresh"

    def test_no_alert_while_fresh(self):
        alert, cursor = self._evaluate(time.time() - 60, cursor="fresh")
        alert.assert_not_called()
        assert cursor == "fresh"


def test_run_failure_alert_is_registered():
    # run_failure_sensor builds a RunStatusSensorDefinition (no failure subclass)
    assert isinstance(metrics_run_failure_alert, dg.RunStatusSensorDefinition)


@dg.op
def _boom() -> None:
    msg = "kaboom"
    raise RuntimeError(msg)


@dg.job
def _failing_job() -> None:
    _boom()


class TestRunFailureAlert:
    def _alert(self, tags: dict[str, str] | None = None):
        instance = dg.DagsterInstance.ephemeral()
        result = _failing_job.execute_in_process(
            instance=instance, raise_on_error=False, tags=tags,
        )
        context = dg.build_run_status_sensor_context(
            sensor_name=metrics_run_failure_alert.name,
            dagster_event=result.get_run_failure_event(),
            dagster_instance=instance,
            dagster_run=result.dagster_run,
        ).for_run_failure()
        with patch("analytics.defs.alerts.send_alert") as alert:
            metrics_run_failure_alert(context)
        alert.assert_called_once()
        return alert.call_args, result.dagster_run.run_id

    def test_names_the_job_and_run_and_links_to_it(self):
        call, run_id = self._alert()
        text = call.args[0]
        assert text.startswith(
            ":rotating_light: Dagster run failed: job `_failing_job`",
        )
        assert f"run `{run_id}`" in text
        assert "partition" not in text
        assert call.kwargs["ui_path"] == f"/runs/{run_id}"

    def test_names_the_partition(self):
        call, _ = self._alert({"dagster/partition": "2024-06-01-10:00"})
        assert ", partition `2024-06-01-10:00`" in call.args[0]


def _backfill(backfill_id: str, end: float | None, error: str | None = None):
    return SimpleNamespace(
        backfill_id=backfill_id,
        status=BulkActionStatus.FAILED,
        title=None,
        error=SimpleNamespace(message=error) if error else None,
        backfill_timestamp=1_000.0,
        backfill_end_timestamp=end,
    )


class TestBackfillInProgress:
    def test_false_without_backfills(self):
        assert backfill_in_progress(dg.DagsterInstance.ephemeral()) is False

    def test_true_with_a_requested_backfill(self):
        instance = dg.DagsterInstance.ephemeral()
        with patch.object(
            dg.DagsterInstance, "get_backfills", return_value=[object()],
        ) as get_backfills:
            assert backfill_in_progress(instance) is True
        filters = get_backfills.call_args.kwargs["filters"]
        assert filters.statuses == [BulkActionStatus.REQUESTED]


class TestCheckDescription:
    def test_none_without_event(self):
        record = SimpleNamespace(event=None, status=None)
        assert check_description(record) is None

    def test_none_while_planned(self):
        record = SimpleNamespace(
            event=SimpleNamespace(dagster_event=object()),
            status=AssetCheckExecutionRecordStatus.PLANNED,
        )
        assert check_description(record) is None


class TestBackfillFailureAlert:
    def _evaluate(self, backfills: list, cursor: str | None):
        instance = dg.DagsterInstance.ephemeral()
        context = dg.build_sensor_context(instance=instance, cursor=cursor)
        with (
            patch.object(
                dg.DagsterInstance, "get_backfills", return_value=backfills,
            ) as get_backfills,
            patch("analytics.defs.alerts.send_alert") as alert,
        ):
            backfill_failure_alert(context)
        return alert, context.cursor, get_backfills

    def test_is_running_by_default(self):
        assert backfill_failure_alert.default_status == dg.DefaultSensorStatus.RUNNING

    def test_queries_failed_states_only(self):
        _, _, get_backfills = self._evaluate([], cursor="0")
        statuses = get_backfills.call_args.kwargs["filters"].statuses
        assert set(statuses) == set(BACKFILL_FAILURE_STATUSES)
        assert BulkActionStatus.CANCELED not in statuses

    def test_first_evaluation_does_not_report_old_failures(self):
        alert, cursor, _ = self._evaluate([_backfill("old", 2_000.0)], cursor=None)
        alert.assert_not_called()
        assert cursor == "2000.0"

    def test_reports_new_failures_once_in_order(self):
        backfills = [
            _backfill("newer", 3_000.0, error="code location failing to load"),
            _backfill("new", 2_500.0),
            _backfill("seen", 2_000.0),
        ]
        alert, cursor, _ = self._evaluate(backfills, cursor="2000.0")
        messages = [c.args[0] for c in alert.call_args_list]
        assert len(messages) == 2
        assert "`new`" in messages[0]
        assert "`newer`" in messages[1]
        assert "code location failing to load" in messages[1]
        assert [c.kwargs["ui_path"] for c in alert.call_args_list] == [
            "/runs/b/new", "/runs/b/newer",
        ]
        assert cursor == "3000.0"

    def test_no_repeat_after_reporting(self):
        alert, cursor, _ = self._evaluate([_backfill("seen", 3_000.0)], "3000.0")
        alert.assert_not_called()
        assert cursor == "3000.0"

    def test_falls_back_to_creation_time_without_end_time(self):
        alert, _, _ = self._evaluate([_backfill("no-end", None)], cursor="500.0")
        alert.assert_called_once()


_AUTOMATION = {"dagster/backfill": "a1", "dagster/from_automation_condition": "true"}
_SCHEDULE = {"dagster/schedule_name": "live_hourly_schedule"}
_USER_BACKFILL = {"dagster/backfill": "big1"}


def _queued(tags: dict[str, str], minutes_ago: float):
    created = datetime.fromtimestamp(time.time() - minutes_ago * 60, tz=UTC)
    return SimpleNamespace(
        dagster_run=SimpleNamespace(tags=tags), create_timestamp=created,
    )


def _requested(backfill_id: str, minutes_ago: float, tags: dict[str, str]):
    return SimpleNamespace(
        backfill_id=backfill_id,
        backfill_timestamp=time.time() - minutes_ago * 60,
        tags=tags,
    )


@pytest.mark.parametrize("tags", [{}, _SCHEDULE, _AUTOMATION])
def test_is_live_run(tags: dict[str, str]):
    assert is_live_run(tags)


def test_a_backfill_run_is_not_live():
    assert not is_live_run(_USER_BACKFILL)


class TestRunQueueBacklogAlert:
    _WAIT = QUEUED_RUN_ALERT_AFTER_SECONDS / 60

    def _evaluate(self, queued: list, backfills: list, cursor: str | None):
        instance = dg.DagsterInstance.ephemeral()
        context = dg.build_sensor_context(instance=instance, cursor=cursor)
        with (
            patch.object(
                dg.DagsterInstance, "get_run_records", return_value=queued,
            ) as get_run_records,
            patch.object(
                dg.DagsterInstance, "get_backfills", return_value=backfills,
            ),
            patch("analytics.defs.alerts.send_alert") as alert,
        ):
            run_queue_backlog_alert(context)
        return alert, context.cursor, get_run_records

    def test_is_running_by_default(self):
        assert (
            run_queue_backlog_alert.default_status == dg.DefaultSensorStatus.RUNNING
        )

    def test_looks_at_queued_runs_only(self):
        _, _, get_run_records = self._evaluate([], [], cursor=None)
        statuses = get_run_records.call_args.kwargs["filters"].statuses
        assert statuses == [dg.DagsterRunStatus.QUEUED]

    def test_alerts_when_live_runs_wait_behind_a_backfill(self):
        queued = [
            _queued(_SCHEDULE, self._WAIT + 15),
            _queued(_AUTOMATION, self._WAIT + 5),
            _queued(_SCHEDULE, 1),  # not waiting long yet
            _queued(_USER_BACKFILL, self._WAIT + 60),  # the backfill's own
        ]
        backfills = [
            _requested("big1", 40, {"dagster/from_ui": "true"}),
            _requested("auto1", 5, _AUTOMATION),
        ]
        alert, cursor, _ = self._evaluate(queued, backfills, cursor="clear")

        alert.assert_called_once()
        text = alert.call_args.args[0]
        assert text.startswith(":warning: 2 run(s) that keep the metrics current")
        assert f"up to {int(self._WAIT + 15)} minutes" in text
        assert "(automation: 1, schedule: 1)" in text
        assert "backfill `big1` (started 40 minutes ago)" in text
        assert "auto1" not in text
        assert alert.call_args.kwargs["ui_path"] == "/runs/b/big1"
        assert cursor == "backlog"

    def test_without_a_backfill_links_to_the_runs(self):
        queued = [_queued({}, self._WAIT + 1)]
        alert, _, _ = self._evaluate(queued, [], cursor=None)
        text = alert.call_args.args[0]
        assert "(other: 1)" in text
        assert "Held by" not in text
        assert alert.call_args.kwargs["ui_path"] == "/runs"

    def test_a_backfills_own_queue_is_not_a_backlog(self):
        queued = [_queued(_USER_BACKFILL, self._WAIT + 60)]
        alert, cursor, _ = self._evaluate(queued, [], cursor=None)
        alert.assert_not_called()
        assert cursor == "clear"

    def test_does_not_repeat_while_in_backlog(self):
        queued = [_queued(_SCHEDULE, self._WAIT + 1)]
        alert, cursor, _ = self._evaluate(queued, [], cursor="backlog")
        alert.assert_not_called()
        assert cursor == "backlog"

    def test_alerts_on_recovery(self):
        alert, cursor, _ = self._evaluate([], [], cursor="backlog")
        alert.assert_called_once()
        assert "moving again" in alert.call_args.args[0]
        assert alert.call_args.kwargs["ui_path"] == "/runs"
        assert cursor == "clear"

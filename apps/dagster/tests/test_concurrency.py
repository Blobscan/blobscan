from pathlib import Path

import dagster as dg
import pytest
import yaml
from dagster._core.definitions.assets.graph.asset_graph import AssetGraph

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
from analytics.defs.automation import default_automation_condition_sensor
from analytics.defs.jobs import LIVE_RUN_TAGS

METRICS_ASSETS = [
    all_time_metrics,
    hourly_metrics,
    daily_metrics,
    weekly_metrics,
    monthly_metrics,
    yearly_metrics,
    address_hourly_metrics,
    address_daily_metrics,
    address_weekly_metrics,
    address_monthly_metrics,
    address_yearly_metrics,
    address_all_time_metrics,
]

_DAGSTER_YAML = Path(__file__).resolve().parent.parent / "dagster.yaml"


@pytest.mark.parametrize("asset", METRICS_ASSETS, ids=lambda a: a.key.path[-1])
def test_each_metrics_asset_has_its_own_pool(asset):
    # Pools apply to every run type (schedules, automation conditions and
    # backfills), unlike job tags.
    [pool] = asset.node_def.pools
    assert pool == f"metrics/{asset.key.path[-1]}"


def test_pools_do_not_set_a_default_limit():
    # A default limit makes Dagster's Postgres storage INSERT and then UPDATE in
    # the same aborted transaction when the pool row already exists
    # (InFailedSqlTransaction), so limits are set explicitly per pool.
    config = yaml.safe_load(_DAGSTER_YAML.read_text())
    assert "default_limit" not in config["concurrency"].get("pools", {})


def _backfill_limit() -> dict:
    config = yaml.safe_load(_DAGSTER_YAML.read_text())
    [limit] = [
        lim for lim in config["concurrency"]["runs"]["tag_concurrency_limits"]
        if lim["key"] == "dagster/backfill"
    ]
    return limit


def test_backfill_limit_applies_per_backfill():
    # Declarative Automation launches its runs as backfills, each with its own
    # id: one limit for all backfills made them wait behind a long one.
    assert _backfill_limit()["value"] == {"applyLimitPerUniqueValue": True}


def test_a_backfill_leaves_room_for_the_live_runs():
    assert _backfill_limit()["limit"] < 5  # max_concurrent_runs


def test_live_runs_go_first():
    # Higher dagster/priority is dequeued first and gets a freed pool slot first.
    assert int(LIVE_RUN_TAGS["dagster/priority"]) > 0


class TestDefaultAutomationConditionSensor:
    def test_replaces_the_implicit_one_under_its_name(self):
        # The name keys the stored on/off state and the cursor.
        assert (
            default_automation_condition_sensor.name
            == "default_automation_condition_sensor"
        )
        # The implicit sensor's default: environments keep their stored state.
        assert (
            default_automation_condition_sensor.default_status
            == dg.DefaultSensorStatus.STOPPED
        )

    def test_tags_its_runs_as_live(self):
        assert default_automation_condition_sensor.run_tags == LIVE_RUN_TAGS

    def test_targets_every_automated_asset(self):
        asset_graph = AssetGraph.from_assets(METRICS_ASSETS)
        automated = {
            key for key in asset_graph.get_all_asset_keys()
            if asset_graph.get(key).automation_condition is not None
        }
        selected = default_automation_condition_sensor.asset_selection.resolve(
            asset_graph,
        )
        assert automated
        assert automated <= selected

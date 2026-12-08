import dagster as dg

from analytics.defs.jobs import LIVE_RUN_TAGS

# Replaces the sensor Dagster creates by itself for the assets with an
# automation condition, only to tag its runs with LIVE_RUN_TAGS (see jobs.py).
# It targets the same assets and checks. The same name keeps that sensor's
# stored state (on or off) and its cursor, and STOPPED by default is what the
# implicit one had, so nothing else changes.
default_automation_condition_sensor = dg.AutomationConditionSensorDefinition(
    "default_automation_condition_sensor",
    target=dg.AssetSelection.all(),
    run_tags=LIVE_RUN_TAGS,
)

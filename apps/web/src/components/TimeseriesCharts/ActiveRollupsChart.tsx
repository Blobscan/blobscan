import { GLOBAL_MAIN_SERIES_COLOR } from "./colors";
import { createTimeseriesChart } from "./factories";

export const ActiveRollupsChart = createTimeseriesChart({
  baseProps: {
    title: "Active Rollups",
    description:
      "The number of rollups with at least one active sender in each period.",
    yAxis: { type: "count" },
    legendPosition: "bottom",
    timeseries: [
      {
        name: "Active Rollups",
        type: "line",
        metric: "totalActiveRollups",
        color: GLOBAL_MAIN_SERIES_COLOR,
      },
    ],
    skeletonOpts: { chart: { variant: "line" }, legend: { itemCount: 1 } },
  },
  requiredMetrics: ["totalActiveRollups"],
  componentName: "ActiveRollupsChart",
});

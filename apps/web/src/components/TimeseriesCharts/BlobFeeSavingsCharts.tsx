import type { Axis } from "../Charts/ChartBase";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";
import { getMetricColumns } from "./helpers";
import type { FormulaMetric } from "./helpers";

const ETHER_AXIS: Axis = {
  type: "count",
  unitType: "ether",
  unit: "wei",
  displayUnit: "ether",
};

const USD_AXIS: Axis = { type: "count", unitType: "fiat", unit: "USD" };

/**
 * Makes a chart that shows a total of each rollup and category in stacked
 * bars, with the total of all of them in the tooltip.
 */
function createTotalByRollupChart({
  title,
  description,
  totalLabel,
  metric,
  yAxis,
  componentName,
}: {
  title: string;
  description: string;
  totalLabel: string;
  metric: FormulaMetric;
  yAxis: Axis;
  componentName: string;
}): TimeseriesChartComponent {
  return createTimeseriesChart({
    baseProps: {
      title,
      description,
      yAxis,
      timeseries: [{ type: "bar", metric, stack: "total" }],
      skeletonOpts: { chart: { variant: "bar" } },
      tooltipOpts: { displayTotal: true, totalLabel },
    },
    requiredMetrics: getMetricColumns(
      metric
    ) as TimeseriesChartComponent["requiredMetrics"],
    componentName,
  });
}

const WASTED_DESCRIPTION =
  "The blob fees that paid for unused blob space in each period. Each blob costs the same, whether it is full or not.";

const SAVED_DESCRIPTION =
  "The estimated cost to send the blob data as calldata, minus the blob base fees, in each period.";

/** The blob fees that paid for unused blob space, by rollup. */
export const WastedBlobFeesChart = createTotalByRollupChart({
  title: "Wasted Blob Fees by Rollup",
  description: WASTED_DESCRIPTION,
  totalLabel: "Total Wasted Blob Fees",
  metric: "totalWastedBlobFee",
  yAxis: ETHER_AXIS,
  componentName: "WastedBlobFeesChart",
});

/** The USD form of WastedBlobFeesChart. */
export const WastedBlobFeesUsdChart = createTotalByRollupChart({
  title: "Wasted Blob Fees by Rollup",
  description: WASTED_DESCRIPTION,
  totalLabel: "Total Wasted Blob Fees",
  metric: "totalWastedBlobFeeUsd",
  yAxis: USD_AXIS,
  componentName: "WastedBlobFeesUsdChart",
});

/** The fees that blobs saved, compared with calldata, by rollup. */
export const TxFeesSavedChart = createTotalByRollupChart({
  title: "Tx Fees Saved by Rollup",
  description: SAVED_DESCRIPTION,
  totalLabel: "Total Tx Fees Saved",
  metric: "totalTxFeesSaved",
  yAxis: ETHER_AXIS,
  componentName: "TxFeesSavedChart",
});

/** The USD form of TxFeesSavedChart. */
export const TxFeesSavedUsdChart = createTotalByRollupChart({
  title: "Tx Fees Saved by Rollup",
  description: SAVED_DESCRIPTION,
  totalLabel: "Total Tx Fees Saved",
  metric: "totalTxFeesSavedUsd",
  yAxis: USD_AXIS,
  componentName: "TxFeesSavedUsdChart",
});

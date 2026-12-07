import type { Axis } from "../Charts/ChartBase";
import { GLOBAL_MAIN_SERIES_COLOR } from "./colors";
import { createTimeseriesChart, createTotalWithAvgChart } from "./factories";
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

const WASTED_DESCRIPTION =
  "The blob fees that paid for unused blob space in each period (bars), and the average wasted blob fee per transaction (line, right axis). Each blob costs the same, whether it is full or not.";

/**
 * The blob fees that paid for unused blob space by rollup, and the average
 * wasted blob fee per transaction.
 */
export const WastedBlobFeesChart = createTotalWithAvgChart({
  title: "Wasted Blob Fees by Rollup",
  description: WASTED_DESCRIPTION,
  avgLabel: "Avg. Wasted Blob Fee",
  totalLabel: "Total Wasted Blob Fees",
  metrics: { total: "totalWastedBlobFee", avg: "wastedBlobFeePerTx" },
  yAxis: ETHER_AXIS,
  componentName: "WastedBlobFeesChart",
});

/**
 * The USD form of WastedBlobFeesChart. The average divides by the
 * transactions that have a USD fee.
 */
export const WastedBlobFeesUsdChart = createTotalWithAvgChart({
  title: "Wasted Blob Fees by Rollup",
  description: WASTED_DESCRIPTION,
  avgLabel: "Avg. Wasted Blob Fee",
  totalLabel: "Total Wasted Blob Fees",
  metrics: { total: "totalWastedBlobFeeUsd", avg: "wastedBlobFeeUsdPerTx" },
  yAxis: USD_AXIS,
  componentName: "WastedBlobFeesUsdChart",
});

const SAVED_DESCRIPTION =
  "The estimated cost to send the blob data as calldata, minus the blob base fees, in each period (bars). A period where the blobs cost more than calldata has a value less than zero. The line (right axis) shows the calldata cost divided by the blob base fees: how many times less the blobs cost.";

function createTxFeesSavedChart({
  total,
  yAxis,
  componentName,
}: {
  total: FormulaMetric;
  yAxis: Axis;
  componentName: string;
}): TimeseriesChartComponent {
  return createTimeseriesChart({
    baseProps: {
      title: "Tx Fees Saved by Rollup",
      description: SAVED_DESCRIPTION,
      yAxis,
      // The ratio has no unit. It is the same in ether and in USD.
      y2Axis: { type: "average" },
      timeseries: [
        { type: "bar", metric: total, stack: "total" },
        {
          name: "Savings Ratio",
          type: "line",
          metric: "blobSavingsRatio",
          color: GLOBAL_MAIN_SERIES_COLOR,
          showArea: false,
          yAxisIndex: 1,
          combined: true,
          z: 3,
        },
      ],
      skeletonOpts: { chart: { variant: "bar" } },
      tooltipOpts: { displayTotal: true, totalLabel: "Total Tx Fees Saved" },
    },
    requiredMetrics: [
      ...new Set([
        ...getMetricColumns(total),
        ...getMetricColumns("blobSavingsRatio"),
      ]),
    ] as TimeseriesChartComponent["requiredMetrics"],
    componentName,
  });
}

/**
 * The fees that blobs saved, compared with calldata, by rollup, and the
 * savings ratio of all the selection.
 */
export const TxFeesSavedChart = createTxFeesSavedChart({
  total: "totalTxFeesSaved",
  yAxis: ETHER_AXIS,
  componentName: "TxFeesSavedChart",
});

/** The USD form of TxFeesSavedChart. */
export const TxFeesSavedUsdChart = createTxFeesSavedChart({
  total: "totalTxFeesSavedUsd",
  yAxis: USD_AXIS,
  componentName: "TxFeesSavedUsdChart",
});

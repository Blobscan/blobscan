import type { Axis } from "../Charts/ChartBase";
import { BLOB_FEE_COLOR, EXECUTION_BASE_FEE_COLOR } from "./colors";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";
import { getMetricColumns } from "./helpers";
import type { DerivedMetric } from "./helpers";

const DESCRIPTION =
  "The average execution fee and the average blob fee of a blob transaction in each period. A period with no execution fee data has no execution fee value.";

function createFeePerTxComparisonChart({
  metrics,
  yAxis,
  componentName,
}: {
  metrics: { execution: DerivedMetric; blob: DerivedMetric };
  yAxis: Axis;
  componentName: string;
}): TimeseriesChartComponent {
  return createTimeseriesChart({
    baseProps: {
      title: "Execution vs. Blob Fee per Tx",
      description: DESCRIPTION,
      yAxis,
      timeseries: [
        {
          name: "Avg. Execution Fee",
          type: "line",
          metric: metrics.execution,
          color: EXECUTION_BASE_FEE_COLOR,
          showArea: false,
        },
        {
          name: "Avg. Blob Fee",
          type: "line",
          metric: metrics.blob,
          color: BLOB_FEE_COLOR,
          showArea: false,
        },
      ],
      skeletonOpts: { chart: { variant: "line" }, legend: { itemCount: 2 } },
    },
    requiredMetrics: [
      ...new Set([
        ...getMetricColumns(metrics.execution),
        ...getMetricColumns(metrics.blob),
      ]),
    ] as TimeseriesChartComponent["requiredMetrics"],
    componentName,
  });
}

/**
 * The average execution fee and the average blob fee of a transaction in
 * two lines. It takes one dataset, for example the sum of the selected
 * rollups.
 */
export const FeePerTxComparisonChart = createFeePerTxComparisonChart({
  metrics: { execution: "executionFeePerTx", blob: "blobBaseFeePerTx" },
  yAxis: {
    type: "average",
    unitType: "ether",
    unit: "wei",
    displayUnit: "ether",
  },
  componentName: "FeePerTxComparisonChart",
});

/** The USD form of FeePerTxComparisonChart. */
export const FeePerTxComparisonUsdChart = createFeePerTxComparisonChart({
  metrics: { execution: "executionFeeUsdPerTx", blob: "avgBlobBaseFeeUsd" },
  yAxis: { type: "average", unitType: "fiat", unit: "USD" },
  componentName: "FeePerTxComparisonUsdChart",
});

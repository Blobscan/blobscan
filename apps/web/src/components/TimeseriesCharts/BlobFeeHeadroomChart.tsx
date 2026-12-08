import { BLOB_FEE_COLOR } from "./colors";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";
import { getMetricColumns } from "./helpers";

/**
 * The maximum blob fee that the senders set, divided by the blob fee that
 * they paid, in each period. It takes one dataset, for example the sum of
 * the selected rollups.
 */
export const BlobFeeHeadroomChart = createTimeseriesChart({
  baseProps: {
    title: "Blob Fee Headroom",
    description:
      "The maximum blob fee that the senders set, divided by the blob fee that they paid, in each period. A value of 3 shows that the senders were ready to pay 3 times the blob fee. A high value shows that the senders set a high limit for a rise of the blob gas price.",
    yAxis: { type: "average" },
    timeseries: [
      {
        name: "Blob Fee Headroom",
        type: "line",
        metric: "blobFeeHeadroom",
        color: BLOB_FEE_COLOR,
        showArea: false,
      },
    ],
    skeletonOpts: { chart: { variant: "line" }, legend: { itemCount: 1 } },
  },
  requiredMetrics: getMetricColumns(
    "blobFeeHeadroom"
  ) as TimeseriesChartComponent["requiredMetrics"],
  componentName: "BlobFeeHeadroomChart",
});

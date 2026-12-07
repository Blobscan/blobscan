import { createTotalWithAvgChart } from "./factories";

/**
 * The total blob base fees in bars, and the average blob base fee per
 * transaction in a line on the right y-axis.
 */
export const BlobBaseFeesChart = createTotalWithAvgChart({
  title: "Blob Base Fees by Rollup",
  description:
    "The total blob base fees in each period (bars), and the average blob base fee per transaction (line, right axis). These fees exclude execution gas fees.",
  avgLabel: "Avg. Blob Base Fee",
  totalLabel: "Total Blob Base Fees",
  metrics: { total: "totalBlobBaseFee", avg: "blobBaseFeePerTx" },
  yAxis: {
    type: "count",
    unitType: "ether",
    unit: "wei",
    displayUnit: "ether",
  },
  componentName: "BlobBaseFeesChart",
});

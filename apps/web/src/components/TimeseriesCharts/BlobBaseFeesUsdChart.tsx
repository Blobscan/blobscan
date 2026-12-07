import { createTotalWithAvgChart } from "./factories";

/**
 * The USD form of BlobBaseFeesChart. The average divides by the transactions
 * that have a USD fee (see avgBlobBaseFeeUsd).
 */
export const BlobBaseFeesUsdChart = createTotalWithAvgChart({
  title: "Blob Base Fees by Rollup",
  description:
    "The total blob base fees in each period, in USD (bars), and the average blob base fee per transaction (line, right axis). These fees exclude execution gas fees.",
  avgLabel: "Avg. Blob Base Fee",
  totalLabel: "Total Blob Base Fees",
  metrics: { total: "totalBlobBaseFeeUsd", avg: "avgBlobBaseFeeUsd" },
  yAxis: { type: "count", unitType: "fiat", unit: "USD" },
  componentName: "BlobBaseFeesUsdChart",
});

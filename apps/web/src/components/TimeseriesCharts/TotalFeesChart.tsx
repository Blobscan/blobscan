import { createTotalWithAvgChart } from "./factories";

const DESCRIPTION =
  "The total fees in each period (bars), and the average total fee per transaction (line, right axis). The total fee is the blob fee and the execution fee. A period with no execution fee data has no value.";

/**
 * The total fees (blob fee and execution fee) by rollup and category in
 * bars, and the average total fee per transaction in a line on the right
 * y-axis.
 */
export const TotalFeesChart = createTotalWithAvgChart({
  title: "Total Fees by Rollup",
  description: DESCRIPTION,
  avgLabel: "Avg. Total Fee",
  totalLabel: "Total Fees",
  metrics: { total: "totalFee", avg: "totalFeePerTx" },
  yAxis: {
    type: "count",
    unitType: "ether",
    unit: "wei",
    displayUnit: "ether",
  },
  componentName: "TotalFeesChart",
});

/**
 * The USD form of TotalFeesChart. The average divides by the transactions
 * that have a USD fee.
 */
export const TotalFeesUsdChart = createTotalWithAvgChart({
  title: "Total Fees by Rollup",
  description: DESCRIPTION,
  avgLabel: "Avg. Total Fee",
  totalLabel: "Total Fees",
  metrics: { total: "totalFeeUsd", avg: "totalFeeUsdPerTx" },
  yAxis: { type: "count", unitType: "fiat", unit: "USD" },
  componentName: "TotalFeesUsdChart",
});

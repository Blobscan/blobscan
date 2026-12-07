import { createTotalWithAvgChart } from "./factories";

const DESCRIPTION =
  "The execution fees of the blob transactions in each period (bars), and the average execution fee per transaction (line, right axis). The execution fee is the execution base fee and the priority fee. A period with no execution fee data has no value.";

/**
 * The execution fees by rollup and category in bars, and the average
 * execution fee per transaction in a line on the right y-axis.
 */
export const ExecutionFeesChart = createTotalWithAvgChart({
  title: "Execution Fees by Rollup",
  description: DESCRIPTION,
  avgLabel: "Avg. Execution Fee",
  totalLabel: "Total Execution Fees",
  metrics: { total: "totalExecutionFee", avg: "executionFeePerTx" },
  yAxis: {
    type: "count",
    unitType: "ether",
    unit: "wei",
    displayUnit: "ether",
  },
  componentName: "ExecutionFeesChart",
});

/**
 * The USD form of ExecutionFeesChart. The average divides by the
 * transactions that have a USD fee.
 */
export const ExecutionFeesUsdChart = createTotalWithAvgChart({
  title: "Execution Fees by Rollup",
  description: DESCRIPTION,
  avgLabel: "Avg. Execution Fee",
  totalLabel: "Total Execution Fees",
  metrics: { total: "totalExecutionFeeUsd", avg: "executionFeeUsdPerTx" },
  yAxis: { type: "count", unitType: "fiat", unit: "USD" },
  componentName: "ExecutionFeesUsdChart",
});

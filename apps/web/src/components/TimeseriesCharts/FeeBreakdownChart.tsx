import type { Axis } from "../Charts/ChartBase";
import { etherFeeAxis, usdFeeAxis } from "./axes";
import {
  BLOB_FEE_COLOR,
  EXECUTION_BASE_FEE_COLOR,
  PRIORITY_FEE_COLOR,
} from "./colors";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";

const DESCRIPTION =
  "The fees of the blob transactions in each period: the execution base fees and the blob fees, which the protocol burns, and the priority fees, which go to the block proposers. A period with no execution fee data shows only the blob fees, and no total.";

type FeeBreakdownMetrics =
  | {
      executionBase: "totalExecutionBaseFee";
      priority: "totalPriorityFee";
      blob: "totalBlobBaseFee";
      total: "totalFee";
    }
  | {
      executionBase: "totalExecutionBaseFeeUsd";
      priority: "totalPriorityFeeUsd";
      blob: "totalBlobBaseFeeUsd";
      total: "totalFeeUsd";
    };

function createFeeBreakdownChart({
  metrics,
  yAxis,
  componentName,
}: {
  metrics: FeeBreakdownMetrics;
  yAxis: Axis;
  componentName: string;
}): TimeseriesChartComponent {
  return createTimeseriesChart({
    baseProps: {
      title: "Fees",
      description: DESCRIPTION,
      yAxis,
      timeseries: [
        {
          name: "Execution Base Fees",
          type: "bar",
          metric: metrics.executionBase,
          stack: "fees",
          color: EXECUTION_BASE_FEE_COLOR,
        },
        {
          name: "Priority Fees",
          type: "bar",
          metric: metrics.priority,
          stack: "fees",
          color: PRIORITY_FEE_COLOR,
        },
        {
          name: "Blob Fees",
          type: "bar",
          metric: metrics.blob,
          stack: "fees",
          color: BLOB_FEE_COLOR,
        },
      ],
      skeletonOpts: { chart: { variant: "bar" }, legend: { itemCount: 3 } },
      // The total is not known in a period with no execution fee data. The
      // tooltip then shows no total, not only the blob fees.
      tooltipOpts: {
        displayTotal: true,
        totalColumn: metrics.total,
        totalLabel: "Total Fees",
      },
    },
    requiredMetrics: [metrics.executionBase, metrics.priority, metrics.blob],
    componentName,
  });
}

/**
 * The fees of each period in stacked bars: the execution base fees, the
 * priority fees and the blob fees. It takes one dataset, for example the sum
 * of the selected rollups.
 */
export const FeeBreakdownChart = createFeeBreakdownChart({
  metrics: {
    executionBase: "totalExecutionBaseFee",
    priority: "totalPriorityFee",
    blob: "totalBlobBaseFee",
    total: "totalFee",
  },
  yAxis: etherFeeAxis(),
  componentName: "FeeBreakdownChart",
});

/** The USD form of FeeBreakdownChart. */
export const FeeBreakdownUsdChart = createFeeBreakdownChart({
  metrics: {
    executionBase: "totalExecutionBaseFeeUsd",
    priority: "totalPriorityFeeUsd",
    blob: "totalBlobBaseFeeUsd",
    total: "totalFeeUsd",
  },
  yAxis: usdFeeAxis(),
  componentName: "FeeBreakdownUsdChart",
});

import type { Axis } from "../Charts/ChartBase";
import {
  BLOB_FEE_COLOR,
  EXECUTION_BASE_FEE_COLOR,
  PRIORITY_FEE_COLOR,
} from "./colors";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";

const DESCRIPTION =
  "The fees of the blob transactions in each period: the execution base fees and the blob fees, which the protocol burns, and the priority fees, which go to the block proposers. A period with no execution fee data shows only the blob fees.";

type FeeBreakdownMetrics =
  | {
      executionBase: "totalExecutionBaseFee";
      priority: "totalPriorityFee";
      blob: "totalBlobBaseFee";
    }
  | {
      executionBase: "totalExecutionBaseFeeUsd";
      priority: "totalPriorityFeeUsd";
      blob: "totalBlobBaseFeeUsd";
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
      tooltipOpts: { displayTotal: true, totalLabel: "Total Fees" },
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
  },
  yAxis: {
    type: "count",
    unitType: "ether",
    unit: "wei",
    displayUnit: "ether",
  },
  componentName: "FeeBreakdownChart",
});

/** The USD form of FeeBreakdownChart. */
export const FeeBreakdownUsdChart = createFeeBreakdownChart({
  metrics: {
    executionBase: "totalExecutionBaseFeeUsd",
    priority: "totalPriorityFeeUsd",
    blob: "totalBlobBaseFeeUsd",
  },
  yAxis: { type: "count", unitType: "fiat", unit: "USD" },
  componentName: "FeeBreakdownUsdChart",
});

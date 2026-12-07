import type { Axis } from "../Charts/ChartBase";
import { BLOB_FEE_COLOR, EXECUTION_BASE_FEE_COLOR } from "./colors";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";

const DESCRIPTION =
  "The ETH that the protocol burned in each period: the execution base fees and the blob fees of the blob transactions. The priority fees go to the block proposers, so they are not included. A period with no execution fee data shows only the blob fees.";

function createEthBurnedChart({
  metrics,
  yAxis,
  componentName,
}: {
  metrics: {
    executionBase: "totalExecutionBaseFee" | "totalExecutionBaseFeeUsd";
    blob: "totalBlobBaseFee" | "totalBlobBaseFeeUsd";
  };
  yAxis: Axis;
  componentName: string;
}): TimeseriesChartComponent {
  return createTimeseriesChart({
    baseProps: {
      title: "ETH Burned",
      description: DESCRIPTION,
      yAxis,
      timeseries: [
        {
          name: "Execution Base Fees",
          type: "bar",
          metric: metrics.executionBase,
          stack: "burned",
          color: EXECUTION_BASE_FEE_COLOR,
        },
        {
          name: "Blob Fees",
          type: "bar",
          metric: metrics.blob,
          stack: "burned",
          color: BLOB_FEE_COLOR,
        },
      ],
      skeletonOpts: { chart: { variant: "bar" }, legend: { itemCount: 2 } },
      tooltipOpts: { displayTotal: true, totalLabel: "ETH Burned" },
    },
    requiredMetrics: [metrics.executionBase, metrics.blob],
    componentName,
  });
}

/**
 * The burned fees of each period in stacked bars: the execution base fees
 * and the blob fees. It takes one dataset, for example the sum of the
 * selected rollups.
 */
export const EthBurnedChart = createEthBurnedChart({
  metrics: { executionBase: "totalExecutionBaseFee", blob: "totalBlobBaseFee" },
  yAxis: { type: "count", unitType: "ether", unit: "wei", displayUnit: "Gwei" },
  componentName: "EthBurnedChart",
});

/** The USD form of EthBurnedChart. */
export const EthBurnedUsdChart = createEthBurnedChart({
  metrics: {
    executionBase: "totalExecutionBaseFeeUsd",
    blob: "totalBlobBaseFeeUsd",
  },
  yAxis: { type: "count", unitType: "fiat", unit: "USD" },
  componentName: "EthBurnedUsdChart",
});

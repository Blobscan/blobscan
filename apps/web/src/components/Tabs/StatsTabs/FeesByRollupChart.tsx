import type { ReactNode } from "react";
import { useState } from "react";

import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import { ChartMetricSelect } from "~/components/Selects";
import type { ChartMetricOption } from "~/components/Selects";
import { BlobBaseFeesChart } from "~/components/TimeseriesCharts/BlobBaseFeesChart";
import { BlobBaseFeesUsdChart } from "~/components/TimeseriesCharts/BlobBaseFeesUsdChart";
import {
  TxFeesSavedChart,
  TxFeesSavedUsdChart,
  WastedBlobFeesChart,
  WastedBlobFeesUsdChart,
} from "~/components/TimeseriesCharts/BlobFeeSavingsCharts";
import {
  ExecutionFeesChart,
  ExecutionFeesUsdChart,
} from "~/components/TimeseriesCharts/ExecutionFeesChart";
import { FeeUnitChart } from "~/components/TimeseriesCharts/FeeUnitChart";
import {
  TotalFeesChart,
  TotalFeesUsdChart,
} from "~/components/TimeseriesCharts/TotalFeesChart";
import type { TimeseriesChartComponent } from "~/components/TimeseriesCharts/factories";
import type { FeeUnit } from "~/components/Toggles";

export const FEE_METRICS = [
  "total",
  "execution",
  "blob",
  "wasted",
  "saved",
] as const;

/** The fee that the Fees by Rollup chart shows for each period. */
export type FeeMetric = (typeof FEE_METRICS)[number];

// The charts of each fee show the total by rollup and category in bars. The
// charts of the paid fees also show the average per transaction in a line.
const CHARTS: Record<
  FeeMetric,
  { eth: TimeseriesChartComponent; usd: TimeseriesChartComponent }
> = {
  total: { eth: TotalFeesChart, usd: TotalFeesUsdChart },
  execution: { eth: ExecutionFeesChart, usd: ExecutionFeesUsdChart },
  blob: { eth: BlobBaseFeesChart, usd: BlobBaseFeesUsdChart },
  wasted: { eth: WastedBlobFeesChart, usd: WastedBlobFeesUsdChart },
  saved: { eth: TxFeesSavedChart, usd: TxFeesSavedUsdChart },
};

const OPTIONS: readonly ChartMetricOption<FeeMetric>[] = [
  { value: "total", label: "Total", description: "Execution and blob fees" },
  {
    value: "execution",
    label: "Execution",
    description: "Base and priority fees",
  },
  { value: "blob", label: "Blob", description: "Blob base fees" },
  {
    value: "wasted",
    label: "Wasted",
    description: "Blob fees of unused blob space",
  },
  {
    value: "saved",
    label: "Saved",
    description: "Calldata cost minus blob fees",
  },
];

export type FeesByRollupChartProps = Omit<
  TimeseriesChartProps,
  "headerControls"
> & {
  /** True when the network has an ETH price: the chart can show USD. */
  hasEthPrice?: boolean;
  headerControls?: (unit: FeeUnit) => ReactNode;
};

/**
 * The fees of each period by rollup and category, in ETH or in USD. A
 * selector in the header selects the fee: the total fee, the execution fee,
 * the blob fee, the wasted blob fee or the tx fees saved.
 */
export function FeesByRollupChart({
  hasEthPrice,
  headerControls,
  ...chartProps
}: FeesByRollupChartProps) {
  const [metric, setMetric] = useState<FeeMetric>("total");
  const { eth, usd } = CHARTS[metric];

  return (
    <FeeUnitChart
      {...chartProps}
      ethChart={eth}
      usdChart={hasEthPrice ? usd : undefined}
      defaultUnit="usd"
      headerControls={(unit) => (
        <div className="flex items-center gap-3">
          <ChartMetricSelect
            options={OPTIONS}
            value={metric}
            onChange={setMetric}
            aria-label="Select the fee"
          />
          {headerControls?.(unit)}
        </div>
      )}
    />
  );
}

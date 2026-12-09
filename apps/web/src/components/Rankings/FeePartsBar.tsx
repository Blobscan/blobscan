import type { FC } from "react";
import { formatEther } from "viem";

import { MetricDistribution } from "~/components/Cards/MetricDistribution";
import type { MetricDistributionPart } from "~/components/Cards/MetricDistribution";
import {
  BLOB_FEE_COLOR,
  EXECUTION_BASE_FEE_COLOR,
  PRIORITY_FEE_COLOR,
} from "~/components/TimeseriesCharts/colors";
import { formatFee } from "./helpers";
import type { RankingMetrics } from "./helpers";

type FeePartKey =
  | "totalExecutionBaseFee"
  | "totalPriorityFee"
  | "totalBlobBaseFee";

// The names, the order and the colors of the fee parts are the same as in
// the fee card of the Stats page.
const FEE_PARTS = [
  {
    key: "totalExecutionBaseFee",
    label: "Execution base",
    color: EXECUTION_BASE_FEE_COLOR,
  },
  { key: "totalPriorityFee", label: "Priority", color: PRIORITY_FEE_COLOR },
  { key: "totalBlobBaseFee", label: "Blob", color: BLOB_FEE_COLOR },
] as const satisfies readonly {
  key: FeePartKey;
  label: string;
  color: { light: string; dark: string };
}[];

/**
 * Returns the parts of the total fee. Returns no parts when the total fee is
 * not available: the blob fee alone is not a value of the fee ranking. The
 * bar is then empty.
 */
function getFeeParts(metrics: RankingMetrics): MetricDistributionPart[] {
  if (metrics.totalFee === null || metrics.totalFee <= 0n) {
    return [];
  }

  return FEE_PARTS.map(({ key, label, color }) => {
    const wei = metrics[key] ?? 0n;

    return {
      label,
      value: Number(formatEther(wei)),
      color,
      // The bar has no legend. With a legend value, the tooltip shows the
      // amount and its share of the total fee.
      legendValue: formatFee(wei),
      tooltipValue: formatFee(wei),
    };
  });
}

export type FeePartsBarProps = {
  /** The metrics of the ranked entity. */
  metrics: RankingMetrics;
};

/**
 * The bar of the fee parts of a ranked entity: the execution base fee, the
 * priority fee and the blob fee. A full bar is the total fee of the entity.
 * The tooltip of a segment gives the amount of the fee part and its
 * percentage.
 */
export const FeePartsBar: FC<FeePartsBarProps> = function ({ metrics }) {
  return (
    <MetricDistribution
      ariaLabel="Fee parts"
      unit="Ether"
      parts={getFeeParts(metrics)}
      hideLegend
    />
  );
};

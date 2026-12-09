import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import type { FeeChartUnit } from "~/components/TimeseriesCharts/FeeUnitChart";
import { SectionLayout } from "./SectionLayout";
import type { CardInfo } from "./helpers/cards";
import { feeMetric, skeletonCards } from "./helpers/cards";
import type { ChartSpec } from "./helpers/charts";
import { getFeeAxes, roleBars, roleLines } from "./helpers/charts";
import { getDerivedMetrics } from "./helpers/metrics";
import type { AnalyticsSectionProps } from "./types";

/** The cards of the section. They are also the skeletons while the data loads. */
const CARDS = {
  total: {
    name: "Total Blob Fees",
    description:
      "Sum of the blob base fees of the transactions. The blob base fee is the blob gas used multiplied by the blob gas price of the block.",
  },
  avgPerTx: {
    name: "Avg. Blob Fee per Tx",
    description: "Mean blob base fee of each blob transaction.",
  },
  costPerKb: {
    name: "Cost per KiB of Blob Data",
    description:
      "Blob fees divided by the size of the blob data. Unused blob space makes this cost higher.",
  },
  calldataSavings: {
    name: "Calldata Savings",
    description:
      "Fees that the address did not pay because it used blobs. It is the cost of the same data as calldata, minus the blob fees.",
  },
  wasted: {
    name: "Wasted Blob Fees",
    description:
      "Part of the blob fees that paid for unused blob space. Each blob costs the same, whether it is full or not.",
  },
} satisfies Record<string, CardInfo>;

function buildCards({
  overall,
  mainRole = "sent",
  showUsd,
}: AnalyticsSectionProps): MetricCardProps[] {
  if (!overall) {
    return skeletonCards(Object.values(CARDS), {
      isSecondaryValueLoading: showUsd,
    });
  }

  const totals = overall[mainRole];
  const dm = getDerivedMetrics(totals);

  return [
    {
      ...CARDS.total,
      ...feeMetric(showUsd, BigInt(totals.totalBlobBaseFee), dm.totalFeeUsd),
    },
    {
      ...CARDS.avgPerTx,
      ...feeMetric(showUsd, dm.avgFeePerTx, dm.avgFeePerTxUsd),
    },
    {
      ...CARDS.costPerKb,
      ...feeMetric(showUsd, dm.costPerKb, dm.costPerKbUsd),
    },
    {
      ...CARDS.calldataSavings,
      ...feeMetric(showUsd, dm.calldataSavings, dm.calldataSavingsUsd),
    },
    {
      ...CARDS.wasted,
      ...feeMetric(showUsd, dm.unusedFee, dm.unusedFeeUsd),
    },
  ];
}

/**
 * Returns a fee chart. Its header has a unit dropdown, and `byFeeUnit` gives
 * the y-axis and the series in the selected unit.
 */
function feeChart(
  info: Pick<ChartSpec, "title" | "description" | "tooltipOpts">,
  byFeeUnit: NonNullable<ChartSpec["byFeeUnit"]>
): ChartSpec {
  return { ...info, ...byFeeUnit("Gwei"), byFeeUnit };
}

function isUsd(unit: FeeChartUnit) {
  return unit === "usd";
}

const CHARTS: ChartSpec[] = [
  feeChart(
    {
      title: "Blob Fees",
      description:
        "Blob base fees of the transactions in each period, by role. The blob base fee is the blob gas used multiplied by the blob gas price of the block.",
      tooltipOpts: { displayTotal: true, totalLabel: "Total Blob Fees" },
    },
    (unit) => ({
      yAxis: getFeeAxes(unit).total,
      series: roleBars(isUsd(unit) ? "FeeUsd" : "Fee"),
    })
  ),
  feeChart(
    {
      title: "Cost per KiB of Blob Data",
      description:
        "Blob fees divided by the size of the blob data in each period, by role. Unused blob space makes this cost higher.",
    },
    (unit) => ({
      yAxis: getFeeAxes(unit).average,
      series: roleLines(isUsd(unit) ? "CostPerKbUsd" : "CostPerKb"),
    })
  ),
];

export const FeesTab: FC<AnalyticsSectionProps> = function (props) {
  return (
    <SectionLayout
      {...props}
      cards={buildCards(props)}
      charts={CHARTS}
      controls={props.timeFrameControl}
    />
  );
};

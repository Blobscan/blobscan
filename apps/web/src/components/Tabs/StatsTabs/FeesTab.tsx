import type { FC } from "react";
import { useMemo } from "react";
import { formatEther } from "viem";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import { MetricProgressBarSkeleton } from "~/components/Cards/MetricProgressBar";
import { MetricRangeBar } from "~/components/Cards/MetricRangeBar";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import {
  FeeBreakdownChart,
  FeeBreakdownUsdChart,
} from "~/components/TimeseriesCharts/FeeBreakdownChart";
import {
  FeePerTxComparisonChart,
  FeePerTxComparisonUsdChart,
} from "~/components/TimeseriesCharts/FeePerTxComparisonChart";
import { FeeUnitChart } from "~/components/TimeseriesCharts/FeeUnitChart";
import {
  BLOB_FEE_COLOR,
  EXECUTION_BASE_FEE_COLOR,
  PRIORITY_FEE_COLOR,
} from "~/components/TimeseriesCharts/colors";
import type { TimeseriesChartComponent } from "~/components/TimeseriesCharts/factories";
import { FeesByRollupChart } from "./FeesByRollupChart";
import { buildFeeValues } from "./helpers/cards";
import {
  buildChartControls,
  buildChartDataProps,
  CHART_COLUMNS,
} from "./helpers/charts";
import {
  getFeeTotals,
  getMaxBlobGasFeeExtremes,
  useFeeSelectionQuery,
} from "./helpers/fees";
import type { FeeTotals } from "./helpers/fees";
import { formatPeriod, getPeriodName } from "./helpers/periods";
import type { PeriodValueExtremes } from "./helpers/periods";
import type { StatsQuery, StatsSectionProps } from "./types";

const FEE_PARTS = [
  {
    key: "executionBase",
    label: "Execution base",
    color: EXECUTION_BASE_FEE_COLOR,
  },
  { key: "priority", label: "Priority", color: PRIORITY_FEE_COLOR },
  { key: "blob", label: "Blob", color: BLOB_FEE_COLOR },
] as const satisfies readonly {
  key: keyof FeeTotals["parts"];
  label: string;
  color: { light: string; dark: string };
}[];

/**
 * A bar with the share of each part of the total fee: the execution base
 * fee, the priority fee and the blob fee.
 */
function FeeDistribution({ parts }: { parts: FeeTotals["parts"] }) {
  const values = FEE_PARTS.map(({ key }) => parts[key]);

  if (values.some((value) => value === undefined)) {
    return <MetricDistributionSkeleton partCount={FEE_PARTS.length} />;
  }

  // The execution fees are not known until the backfill of the execution
  // fee data is done.
  if (values.some((value) => value === null)) {
    return (
      <div className="text-sm text-contentTertiary-light dark:text-contentTertiary-dark">
        No execution fee data
      </div>
    );
  }

  return (
    <MetricDistribution
      ariaLabel="Share of each part of the total fees"
      unit="ETH"
      parts={FEE_PARTS.map(({ label, color }, i) => ({
        label,
        value: Number(formatEther(values[i] ?? BigInt(0))),
        color,
      }))}
    />
  );
}

/**
 * A bar from the lowest to the highest average maximum blob gas fee of one
 * period, with a dot at the average of the time frame. The database has no
 * maximum and minimum of a single transaction, so the ends are averages.
 */
function MaxBlobGasFeeRange({
  avg,
  extremes,
  isLoading,
}: {
  avg?: number | bigint;
  extremes?: PeriodValueExtremes;
  isLoading: boolean;
}) {
  if (isLoading) {
    return <MetricProgressBarSkeleton />;
  }

  if (avg === undefined || !extremes) {
    return null;
  }

  const periodName = getPeriodName(extremes.granularity);

  return (
    <MetricRangeBar
      value={Number(avg)}
      valueLabel="Average"
      range={{
        min: {
          label: `Lowest ${periodName} avg`,
          value: extremes.min.value,
          detail: formatPeriod(extremes.min.at, extremes.granularity),
        },
        max: {
          label: `Highest ${periodName} avg`,
          value: extremes.max.value,
          detail: formatPeriod(extremes.max.at, extremes.granularity),
        },
      }}
      type="ethereum"
      ariaLabel="Average maximum blob gas fee range"
    />
  );
}

function getFeesCards(
  { variant, metrics, hasEthPrice }: StatsSectionProps,
  selection: StatsQuery,
  maxFeeExtremes: PeriodValueExtremes | undefined
): MetricCardProps[] {
  const totals = getFeeTotals(metrics);

  return [
    {
      name: "Total Fees",
      description:
        "The blob fees and the execution fees of the blob transactions. The bar shows the share of the execution base fee, the priority fee and the blob fee. The execution fees are not known for a period until all its transactions have execution fee data.",
      ...buildFeeValues(hasEthPrice, totals.total, !metrics),
      footer: <FeeDistribution parts={totals.parts} />,
    },
    {
      name: "Total Blob Fees",
      description:
        "The total blob base fees. These fees exclude execution gas fees.",
      ...buildFeeValues(
        hasEthPrice,
        {
          eth: totals.parts.blob,
          usd: metrics ? metrics.totalBlobBaseFeeUsd ?? null : undefined,
        },
        !metrics
      ),
    },
    {
      name: "ETH Burned",
      description:
        "The fees that the protocol burns: the blob fees and the execution base fees. The priority fees go to the block proposers.",
      ...buildFeeValues(hasEthPrice, totals.burned, !metrics),
    },
    {
      name: "Avg. Fee per Tx",
      description:
        "The average total fee of a blob transaction: the blob fee and the execution fee.",
      ...buildFeeValues(hasEthPrice, totals.avgPerTx, !metrics),
    },
    {
      name: "Total Tx Fees Saved",
      description:
        "The estimated cost to send blob data as calldata, minus the blob base fees.",
      ...buildFeeValues(hasEthPrice, totals.calldataSavings, !metrics),
    },
    {
      name: "Avg. Max Blob Gas Fee",
      description:
        variant === "detail"
          ? "The average maximum fee per unit of blob gas set by transaction senders. The bar shows the lowest and the highest averages of one period of the time frame."
          : "The average maximum fee per unit of blob gas set by transaction senders.",
      metric: {
        primary: { value: metrics?.avgMaxBlobGasFee, type: "ethereum" },
      },
      footer:
        variant === "detail" ? (
          <MaxBlobGasFeeRange
            avg={metrics?.avgMaxBlobGasFee}
            extremes={maxFeeExtremes}
            // The bar comes from the periods of the charts.
            isLoading={!metrics || selection.isLoading}
          />
        ) : undefined,
    },
  ];
}

export const FeesTab: FC<StatsSectionProps> = function (props) {
  const { variant, categorized, hasEthPrice } = props;
  const selection = useFeeSelectionQuery(categorized);
  // Only a detail page has the periods of its time frame. The overview cards
  // are all-time values, and its charts show only the last days.
  const selectionDatasets =
    variant === "detail" ? selection.datasets : undefined;
  const maxFeeExtremes = useMemo(
    () => getMaxBlobGasFeeExtremes(selectionDatasets),
    [selectionDatasets]
  );

  const feeChart = (
    query: StatsQuery,
    ethChart: TimeseriesChartComponent,
    usdChart: TimeseriesChartComponent
  ) => (
    <FeeUnitChart
      {...buildChartDataProps(variant, query)}
      ethChart={ethChart}
      usdChart={hasEthPrice ? usdChart : undefined}
      defaultUnit="usd"
      headerControls={() => buildChartControls(variant, "fees")}
    />
  );

  return (
    <MetricsSectionLayout
      cards={getFeesCards(props, selection, maxFeeExtremes)}
      chartColumns={CHART_COLUMNS[variant]}
    >
      {feeChart(selection, FeeBreakdownChart, FeeBreakdownUsdChart)}
      <FeesByRollupChart
        {...buildChartDataProps(variant, categorized)}
        hasEthPrice={hasEthPrice}
        headerControls={() => buildChartControls(variant, "fees")}
      />
      {/* The overview shows two charts on each line, so it shows two. */}
      {variant === "detail" &&
        feeChart(
          selection,
          FeePerTxComparisonChart,
          FeePerTxComparisonUsdChart
        )}
    </MetricsSectionLayout>
  );
};

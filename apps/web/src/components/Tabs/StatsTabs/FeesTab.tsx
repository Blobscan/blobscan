import type { FC } from "react";
import { useMemo } from "react";
import { formatEther } from "viem";

import { convertWei, formatWei, prettyFormatWei } from "@blobscan/eth-format";

import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import {
  MetricProgressBar,
  MetricProgressBarSkeleton,
} from "~/components/Cards/MetricProgressBar";
import { MetricRangeBar } from "~/components/Cards/MetricRangeBar";
import {
  BlobCostPerKibChart,
  BlobCostPerKibUsdChart,
} from "~/components/TimeseriesCharts/BlobCostPerKibChart";
import { BlobFeeHeadroomChart } from "~/components/TimeseriesCharts/BlobFeeHeadroomChart";
import {
  TxFeesSavedChart,
  TxFeesSavedUsdChart,
} from "~/components/TimeseriesCharts/BlobFeeSavingsCharts";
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
import type { StatPageName } from "~/routes";
import { formatEthFiatPrice } from "~/utils";
import { FeesByRollupChart } from "./FeesByRollupChart";
import { buildFeeValues } from "./helpers/cards";
import {
  buildChartControls,
  buildChartDataProps,
  buildChartProps,
} from "./helpers/charts";
import {
  getFeeTotals,
  getAverageExtremes,
  useFeeSelectionQuery,
} from "./helpers/fees";
import type { CardValue, FeeAmount, FeeTotals } from "./helpers/fees";
import { formatPeriod, getPeriodName } from "./helpers/periods";
import type { PeriodValueExtremes } from "./helpers/periods";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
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

/** Gives the USD value of an amount in wei, at an ETH price in USD. */
function toUsd(wei?: number | null, ethPrice?: number) {
  return wei === undefined || wei === null || ethPrice === undefined
    ? undefined
    : Number(convertWei(wei, "ether")) * ethPrice;
}

/**
 * A bar with each part of the total fee: the execution base fee, the
 * priority fee and the blob fee. The legend shows the amount of each part in
 * ether. The tooltip shows the full amount, the USD value when the network
 * has an ETH price, and the share of the total.
 */
function FeeDistribution({
  parts,
  partsUsd,
  hasEthPrice,
}: Pick<FeeTotals, "parts" | "partsUsd"> & { hasEthPrice?: boolean }) {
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
      ariaLabel="Total fees by fee type"
      unit="Ether"
      parts={FEE_PARTS.map(({ key, label, color }) => {
        const wei = parts[key] ?? BigInt(0);
        const usd = partsUsd[key];

        return {
          label,
          value: Number(formatEther(wei)),
          color,
          legendValue: prettyFormatWei(wei, { toUnit: "ether" }),
          tooltipValue: formatWei(wei, { toUnit: "ether" }),
          secondaryValue:
            hasEthPrice && usd !== undefined && usd !== null
              ? formatEthFiatPrice(usd)
              : undefined,
        };
      })}
    />
  );
}

/**
 * A bar from the lowest to the highest average of one period, with a dot at
 * the average of the time frame. The database has no maximum and minimum of
 * a single transaction, so the ends are averages. Only a detail page has the
 * periods of its time frame.
 */
function PeriodAverageRangeBar({
  avg,
  extremes,
  isLoading,
  ariaLabel,
}: {
  avg?: number | bigint | null;
  extremes?: PeriodValueExtremes;
  isLoading: boolean;
  ariaLabel: string;
}) {
  if (isLoading) {
    return <MetricProgressBarSkeleton />;
  }

  if (avg === undefined || avg === null || !extremes) {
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
      ariaLabel={ariaLabel}
    />
  );
}

/**
 * A bar with the blob fees that paid for unused blob space, out of all the
 * blob fees, the same as on the address page.
 */
function WastedBlobFeesProgress({
  wasted,
  blobFees,
}: {
  wasted: CardValue<bigint | number>;
  blobFees: CardValue<bigint>;
}) {
  if (wasted === undefined || blobFees === undefined) {
    return <MetricProgressBarSkeleton />;
  }

  if (wasted === null || !blobFees) {
    return null;
  }

  return (
    <MetricProgressBar
      type="ethereum"
      value={Number(wasted)}
      total={Number(blobFees)}
      ariaLabel="Wasted blob fees"
    />
  );
}

type PeriodAverages = {
  feePerTx?: PeriodValueExtremes;
  maxBlobGasFee?: PeriodValueExtremes;
};

/**
 * The views of the Fees section: one view for each chart, with the cards
 * about that chart. A detail page shows one view, and the overview shows all
 * of them.
 */
function getFeesViews(
  { variant, metrics, categorized, hasEthPrice }: StatsSectionProps,
  selection: StatsQuery,
  averages: PeriodAverages
): StatsChartView[] {
  const totals = getFeeTotals(metrics);
  // On a detail page, the bars of the averages come from the periods of the
  // charts.
  const isAverageLoading = !metrics || selection.isLoading;
  const feeValues = (
    amount: FeeAmount,
    opts?: Parameters<typeof buildFeeValues>[3]
  ) => buildFeeValues(hasEthPrice, amount, !metrics, opts);

  const feeChart = (
    query: StatsQuery,
    page: StatPageName,
    ethChart: TimeseriesChartComponent,
    usdChart: TimeseriesChartComponent
  ) => (
    <FeeUnitChart
      {...buildChartDataProps(variant, query)}
      ethChart={ethChart}
      usdChart={hasEthPrice ? usdChart : undefined}
      defaultUnit="usd"
      headerControls={() => buildChartControls(variant, page)}
    />
  );

  return [
    {
      page: "fees",
      cards: [
        {
          name: "Total Fees",
          description:
            "The blob fees and the execution fees of the blob transactions. The bar shows the share of the execution base fee, the priority fee and the blob fee. The execution fees are not known for a period until all its transactions have execution fee data.",
          ...feeValues(totals.total),
          footer: (
            <FeeDistribution
              parts={totals.parts}
              partsUsd={totals.partsUsd}
              hasEthPrice={hasEthPrice}
            />
          ),
        },
        {
          name: "ETH Burned",
          description:
            "The fees that the protocol burns: the blob fees and the execution base fees. The priority fees go to the block proposers.",
          ...feeValues(totals.burned),
        },
      ],
      chart: feeChart(
        selection,
        "fees",
        FeeBreakdownChart,
        FeeBreakdownUsdChart
      ),
    },
    {
      page: "total-fees",
      cards: [
        {
          name: "Wasted Blob Fees",
          description:
            "The part of the blob fees that paid for unused blob space. Each blob costs the same, whether it is full or not. The bar compares it with all the blob fees.",
          ...feeValues(totals.wastedBlobFees),
          footer: (
            <WastedBlobFeesProgress
              wasted={totals.wastedBlobFees.eth}
              blobFees={totals.parts.blob}
            />
          ),
          // On the overview, the two cards with a bar are alone in the first
          // row (see overviewFirstCards).
          endsRow: variant === "overview",
        },
      ],
      chart: (
        <FeesByRollupChart
          {...buildChartDataProps(variant, categorized)}
          hasEthPrice={hasEthPrice}
          headerControls={() => buildChartControls(variant, "total-fees")}
        />
      ),
    },
    {
      page: "tx-fees-saved",
      cards: [
        {
          name: "Total Tx Fees Saved",
          description:
            "The estimated cost to send blob data as calldata, minus the blob fees.",
          ...feeValues(totals.calldataSavings),
        },
      ],
      chart: feeChart(
        categorized,
        "tx-fees-saved",
        TxFeesSavedChart,
        TxFeesSavedUsdChart
      ),
    },
    {
      page: "avg-fees",
      cards: [
        {
          name: "Avg. Fee per Tx",
          description:
            variant === "detail"
              ? "The average total fee of a blob transaction: the blob fee and the execution fee. The bar shows the lowest and the highest averages of one period of the time frame."
              : "The average total fee of a blob transaction: the blob fee and the execution fee.",
          ...feeValues(totals.avgPerTx),
          footer:
            variant === "detail" ? (
              <PeriodAverageRangeBar
                avg={totals.avgPerTx.eth}
                extremes={averages.feePerTx}
                isLoading={isAverageLoading}
                ariaLabel="Average fee per transaction range"
              />
            ) : undefined,
        },
        {
          name: "Avg. Max Blob Gas Fee",
          description:
            variant === "detail"
              ? "The average maximum fee per unit of blob gas set by transaction senders. The bar shows the lowest and the highest averages of one period of the time frame."
              : "The average maximum fee per unit of blob gas set by transaction senders.",
          ...feeValues(
            {
              eth: metrics?.avgMaxBlobGasFee,
              usd: toUsd(metrics?.avgMaxBlobGasFee, metrics?.avgEthPrice),
            },
            // The USD value of a unit of blob gas is a small part of a cent.
            { isSmallAmount: true }
          ),
          footer:
            variant === "detail" ? (
              <PeriodAverageRangeBar
                avg={metrics?.avgMaxBlobGasFee}
                extremes={averages.maxBlobGasFee}
                isLoading={isAverageLoading}
                ariaLabel="Average maximum blob gas fee range"
              />
            ) : undefined,
        },
      ],
      chart: feeChart(
        selection,
        "avg-fees",
        FeePerTxComparisonChart,
        FeePerTxComparisonUsdChart
      ),
    },
    {
      page: "blob-cost-per-kib",
      cards: [
        {
          name: "Avg. Cost per Blob",
          description:
            "The average blob fee of a blob. Each blob costs the same, whether it is full or not.",
          ...feeValues(totals.costPerBlob),
        },
        {
          name: "Avg. Cost per KiB",
          description:
            "The blob fee of a KiB of blob data. The unused blob space is not in the data, so it costs more when the blobs are not full.",
          ...feeValues(totals.costPerKib, { isSmallAmount: true }),
        },
      ],
      chart: feeChart(
        categorized,
        "blob-cost-per-kib",
        BlobCostPerKibChart,
        BlobCostPerKibUsdChart
      ),
    },
    {
      page: "blob-fee-headroom",
      cards: [
        {
          name: "Blob Fee Headroom",
          description:
            "The maximum blob fee that the senders set, divided by the blob fee that they paid. A value of 3 shows that the senders were ready to pay 3 times the blob fee.",
          metric: {
            primary: {
              value: totals.blobFeeHeadroom,
              unit: "×",
              numberFormatOpts: { maximumFractionDigits: 2 },
            },
          },
        },
      ],
      chart: (
        <BlobFeeHeadroomChart
          {...buildChartProps(variant, selection, "blob-fee-headroom")}
        />
      ),
    },
  ];
}

export const FeesTab: FC<StatsSectionProps> = function (props) {
  const { variant, categorized } = props;
  const selection = useFeeSelectionQuery(categorized);
  // Only a detail page has the periods of its time frame. The overview cards
  // are all-time values, and its charts show only the last days.
  const selectionDatasets =
    variant === "detail" ? selection.datasets : undefined;
  const averages = useMemo<PeriodAverages>(
    () => ({
      feePerTx: getAverageExtremes(selectionDatasets, "totalFeePerTx"),
      maxBlobGasFee: getAverageExtremes(
        selectionDatasets,
        "maxBlobGasFeePerTx"
      ),
    }),
    [selectionDatasets]
  );

  return (
    <StatsViewsLayout
      variant={variant}
      views={getFeesViews(props, selection, averages)}
      page={props.page}
      // The two cards with a bar are in the first row of the overview.
      overviewFirstCards={["Total Fees", "Wasted Blob Fees"]}
    />
  );
};

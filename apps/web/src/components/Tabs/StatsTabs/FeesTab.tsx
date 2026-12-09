import type { FC } from "react";
import { useMemo } from "react";
import { formatEther } from "viem";

import { convertWei, formatWei, prettyFormatWei } from "@blobscan/eth-format";

import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import type { MetricDistributionPart } from "~/components/Cards/MetricDistribution";
import {
  MetricProgressBar,
  MetricProgressBarSkeleton,
} from "~/components/Cards/MetricProgressBar";
import { formatSeriesName } from "~/components/Charts/ChartBase/helpers/formatters";
import {
  DEFAULT_SERIES_COLOR,
  getDimensionColor,
} from "~/components/Charts/ChartBase/helpers/series";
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
import { isRollupDatasetId } from "~/components/TimeseriesCharts/helpers";
import { CATEGORY_COLORS } from "~/defintions/categories";
import type { StatPageName } from "~/routes";
import type { TimeseriesDimension } from "~/types";
import { formatEthFiatPrice } from "~/utils";
import { FeesByRollupChart } from "./FeesByRollupChart";
import { buildFeeValues, PeriodRangeBar } from "./helpers/cards";
import type { PeriodRangeBarProps } from "./helpers/cards";
import {
  buildChartControls,
  buildChartDataProps,
  buildChartProps,
} from "./helpers/charts";
import {
  getDimensionFees,
  getFeeTotals,
  getAverageExtremes,
  useFeeSelectionQuery,
} from "./helpers/fees";
import type {
  CardValue,
  DimensionFee,
  FeeAmount,
  FeeTotals,
} from "./helpers/fees";
import type { PeriodValueExtremes } from "./helpers/periods";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsQuery, StatsSectionProps, StatsVariant } from "./types";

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

const NO_EXECUTION_FEE_DATA = (
  <div className="text-sm text-contentTertiary-light dark:text-contentTertiary-dark">
    No execution fee data
  </div>
);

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
    return NO_EXECUTION_FEE_DATA;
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
 * The maximum number of rollups with their own segment in the rollup bar. A
 * network can have tens of rollups, and a bar with a segment for each one is
 * not easy to read. The rollups with the largest fees have their own
 * segment (see also MIN_ROLLUP_SEGMENT_SHARE), and one segment adds the fees
 * of the other rollups. On the overview, the card has a third of the line,
 * so its bar shows fewer rollups. The bar can show one rollup more than this
 * number: when only one rollup stays without a segment, it gets its own
 * segment.
 */
const MAX_BAR_ROLLUPS: Record<StatsVariant, number> = {
  overview: 9,
  detail: 20,
};

/**
 * The minimum share of the total fees that gives a rollup its own segment in
 * the rollup bar. A segment with a smaller share is too thin to see and to
 * point at. On mainnet, about 13 of 70 rollups have 1% or more of the
 * all-time fees.
 */
const MIN_ROLLUP_SEGMENT_SHARE = 0.01;

/** The number of legend items of the placeholder of the rollup bar. */
const DIMENSION_SKELETON_PART_COUNT = 4;

/**
 * The name and the color of a category or rollup, the same as in the charts.
 * The id of its dataset has the type and the name of the dimension.
 */
function getDimensionPart(
  id: DimensionFee["id"]
): Pick<MetricDistributionPart, "label" | "color"> {
  const separator = id.indexOf("-");
  const name = id.slice(separator + 1);
  const dimension = {
    type: id.slice(0, separator),
    name,
  } as TimeseriesDimension;

  return {
    label: formatSeriesName(name),
    color: {
      light: getDimensionColor(dimension, "light") ?? DEFAULT_SERIES_COLOR,
      dark: getDimensionColor(dimension, "dark") ?? DEFAULT_SERIES_COLOR,
    },
  };
}

/**
 * Adds the fees of the rollups that have no segment of their own. The USD
 * sum is not known when no rollup has a USD fee.
 */
function sumDimensionFees(fees: DimensionFee[]) {
  const usdFees = fees.flatMap(({ usd }) => (usd === null ? [] : [usd]));

  return {
    eth: fees.reduce((sum, { eth }) => sum + (eth ?? BigInt(0)), BigInt(0)),
    usd: usdFees.length ? usdFees.reduce((sum, usd) => sum + usd, 0) : null,
  };
}

/**
 * A bar with the total fee of the rollups and of the other blob
 * transactions. The rollups with a share of 1% or more have their own
 * segment, up to a maximum number (see MAX_BAR_ROLLUPS). One segment adds
 * the fees of the other rollups. The bar has the same form as the bar of the
 * fee types: the legend shows the amounts in ether, and the tooltip shows
 * the full amount, the USD value when the network has an ETH price, and the
 * share of the total. The legend has one row and scrolls.
 */
function DimensionFeeDistribution({
  fees,
  variant,
  hasEthPrice,
}: {
  fees?: DimensionFee[];
  variant: StatsVariant;
  hasEthPrice?: boolean;
}) {
  if (!fees) {
    return (
      <MetricDistributionSkeleton partCount={DIMENSION_SKELETON_PART_COUNT} />
    );
  }

  // The execution fees are not known until the backfill of the execution
  // fee data is done.
  if (fees.some(({ eth }) => eth === null)) {
    return NO_EXECUTION_FEE_DATA;
  }

  if (!fees.length) {
    return null;
  }

  // The fees are in order: the rollups from the largest fee, then the
  // categories.
  const rollups = fees.filter(({ id }) => isRollupDatasetId(id));
  const categories = fees.filter(({ id }) => !isRollupDatasetId(id));
  const total = Number(sumDimensionFees(fees).eth);
  // A rollup has its own segment when its share is large enough to see, up
  // to the maximum number of rollups.
  const largeRollups = rollups
    .filter(({ eth }) => Number(eth) >= total * MIN_ROLLUP_SEGMENT_SHARE)
    .slice(0, MAX_BAR_ROLLUPS[variant]);
  // A group of one is not a group: that rollup has its own segment. Thus
  // the bar can show one rollup more than the maximum number.
  const shownRollups =
    rollups.length - largeRollups.length === 1 ? rollups : largeRollups;
  const groupedRollups = rollups.slice(shownRollups.length);
  const toPart = (
    part: Pick<MetricDistributionPart, "label" | "color">,
    { eth, usd }: Pick<DimensionFee, "eth" | "usd">
  ): MetricDistributionPart => {
    const wei = eth ?? BigInt(0);

    return {
      ...part,
      value: Number(formatEther(wei)),
      legendValue: prettyFormatWei(wei, { toUnit: "ether" }),
      tooltipValue: formatWei(wei, { toUnit: "ether" }),
      secondaryValue:
        hasEthPrice && usd !== null ? formatEthFiatPrice(usd) : undefined,
    };
  };

  return (
    <MetricDistribution
      ariaLabel="Total fees by rollup"
      unit="Ether"
      legendLayout="row"
      parts={[
        ...shownRollups.map((fee) => toPart(getDimensionPart(fee.id), fee)),
        ...(groupedRollups.length
          ? [
              toPart(
                {
                  label: shownRollups.length
                    ? `${groupedRollups.length} more rollups`
                    : `${groupedRollups.length} rollups`,
                  // The color of the rollup category in the charts.
                  color: CATEGORY_COLORS.rollup,
                },
                sumDimensionFees(groupedRollups)
              ),
            ]
          : []),
        ...categories.map((fee) => toPart(getDimensionPart(fee.id), fee)),
      ]}
    />
  );
}

/**
 * The props of the bar of an average fee: from the lowest to the highest
 * average of one period, with a dot at the average of the time frame and a
 * marker at each end. The
 * database has no maximum and minimum of a single transaction, so the ends
 * are averages. Only a detail page has the periods of its time frame.
 */
const AVERAGE_FEE_BAR_PROPS = {
  periodValue: "average",
  type: "ethereum",
} as const satisfies Partial<PeriodRangeBarProps>;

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
  {
    variant,
    metrics,
    dimensionMetrics,
    categorized,
    hasEthPrice,
  }: StatsSectionProps,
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
          name: "Total Fees by Rollup",
          description:
            "The blob fees and the execution fees of the blob transactions. The bar shows the fees of the rollups with the largest fees, of the other rollups together, and of the other blob transactions.",
          ...feeValues(totals.total),
          footer: (
            <DimensionFeeDistribution
              fees={getDimensionFees(dimensionMetrics)}
              variant={variant}
              hasEthPrice={hasEthPrice}
            />
          ),
        },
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
              ? "The average total fee of a blob transaction: the blob fee and the execution fee. The bar goes from the lowest to the highest average of one period of the time frame, and the markers show these averages."
              : "The average total fee of a blob transaction: the blob fee and the execution fee.",
          ...feeValues(totals.avgPerTx),
          footer:
            variant === "detail" ? (
              <PeriodRangeBar
                {...AVERAGE_FEE_BAR_PROPS}
                average={totals.avgPerTx.eth}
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
              ? "The average maximum fee per unit of blob gas set by transaction senders. The bar goes from the lowest to the highest average of one period of the time frame, and the markers show these averages."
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
              <PeriodRangeBar
                {...AVERAGE_FEE_BAR_PROPS}
                average={metrics?.avgMaxBlobGasFee}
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
      section={props}
      views={getFeesViews(props, selection, averages)}
    />
  );
};

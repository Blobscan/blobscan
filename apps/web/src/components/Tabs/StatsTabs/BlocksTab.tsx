import type { FC, ReactNode } from "react";
import { useMemo } from "react";

import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import {
  formatAmount,
  MetricProgressBarSkeleton,
} from "~/components/Cards/MetricProgressBar";
import { MetricRangeBar } from "~/components/Cards/MetricRangeBar";
import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import { AvgBlobTxsPerBlockChart } from "~/components/TimeseriesCharts/AvgBlobTxsPerBlockChart";
import { AvgBlobsPerBlockChart } from "~/components/TimeseriesCharts/AvgBlobsPerBlockChart";
import { TotalBlocksChart } from "~/components/TimeseriesCharts/TotalBlocksChart";
import {
  GLOBAL_MAIN_SERIES_COLOR,
  GLOBAL_SECONDARY_SERIES_COLOR,
} from "~/components/TimeseriesCharts/colors";
import type { TimeseriesChartComponent } from "~/components/TimeseriesCharts/factories";
import {
  addComputedColumns,
  toSingleDataset,
} from "~/components/TimeseriesCharts/helpers";
import type {
  DerivedMetric,
  TimeseriesDataset,
} from "~/components/TimeseriesCharts/helpers";
import { TooltipContent } from "~/components/Tooltip";
import type { StatPageName } from "~/routes";
import { formatNumber } from "~/utils";
import { getPeriodAverageMarkers, markNetworkWide } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import type { AggregatedMetrics } from "./helpers/metrics";
import { formatPeriod, getPeriodValueExtremes } from "./helpers/periods";
import type { PeriodValueExtremes } from "./helpers/periods";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsSectionProps } from "./types";

const AVERAGE_FORMAT = { maximumFractionDigits: 2 };

type Total = "totalBlobs" | "totalTransactions";

/**
 * The blocks that divide a total. "totalChainBlocks" counts all the blocks,
 * with or without blobs. "totalBlocks" counts only the blocks with blobs.
 */
type Divisor = "totalChainBlocks" | "totalBlocks";

type PerBlockValues = {
  average?: number;
  /** The periods with the lowest and the highest averages. */
  extremes?: PeriodValueExtremes;
};

type BarOptions = PerBlockValues & {
  isLoading: boolean;
  /** The maximum number of blobs that a block allows. */
  maxBlobsPerBlock?: number;
};

type PerBlockAverage = {
  page: StatPageName;
  name: string;
  /** What the average counts, for example "blobs". */
  noun: string;
  /** The text of the card: what the average is. */
  text: string;
  total: Total;
  divisor: Divisor;
  /** The average of one period of the chart. */
  periodMetric: DerivedMetric;
  Chart: TimeseriesChartComponent;
  /**
   * True when a fork changes the values of the chart. The chart then marks
   * the fork activations of its periods.
   */
  hasForkMarkers?: boolean;
  /** Gives the bar of the card. */
  renderBar: (options: BarOptions) => ReactNode;
};

type LimitRangeBarProps = BarOptions & {
  /** What the average counts, for example "blobs". */
  noun: string;
  /** The lowest number that a block can have, and why. */
  min: { value: number; detail: string };
  /** Why the maximum number of blobs of a block is the highest number. */
  maxDetail: string;
};

/**
 * A bar from the lowest to the highest number that a block allows, with a
 * dot at the average. The highest number is the maximum number of blobs of a
 * block. On a detail page, markers show the lowest and the highest averages
 * of one period. The bar loads while its data loads. It is not there when a
 * value is not known.
 */
function LimitRangeBar({
  noun,
  min,
  maxDetail,
  average,
  extremes,
  isLoading,
  maxBlobsPerBlock,
}: LimitRangeBarProps) {
  if (isLoading) {
    return <MetricProgressBarSkeleton />;
  }

  if (average === undefined || maxBlobsPerBlock === undefined) {
    return null;
  }

  const markers = getPeriodAverageMarkers(extremes, {
    labels: { min: "Min avg", max: "Max avg" },
    renderTooltip: (heading, { value, at }) => (
      <TooltipContent heading={heading}>
        <span className="text-content-light dark:text-content-dark">
          {formatAmount(value, "count", "full", { unit: noun })}
        </span>{" "}
        {formatPeriod(at, extremes?.granularity)}
      </TooltipContent>
    ),
  });

  return (
    <MetricRangeBar
      value={average}
      valueLabel="Average"
      range={{
        min: { label: "Min", ...min },
        max: {
          label: "Max allowed",
          value: maxBlobsPerBlock,
          detail: maxDetail,
        },
      }}
      markers={markers}
      unit={noun}
      ariaLabel={`Average ${noun} in a block range`}
    />
  );
}

/**
 * A bar with the blocks that contain blobs and the blocks with no blobs. The
 * colors are those of the Blocks chart. The bar loads while the stats load.
 * It is not there when the number of all the blocks is not known.
 */
function BlocksDistribution({ metrics }: { metrics?: AggregatedMetrics }) {
  if (!metrics) {
    return <MetricDistributionSkeleton partCount={2} />;
  }

  const { totalBlocks, totalChainBlocks } = metrics;

  if (totalBlocks === undefined || !totalChainBlocks) {
    return null;
  }

  const parts = [
    {
      label: "With Blobs",
      value: totalBlocks,
      color: GLOBAL_MAIN_SERIES_COLOR,
    },
    {
      label: "Without Blobs",
      value: Math.max(totalChainBlocks - totalBlocks, 0),
      color: GLOBAL_SECONDARY_SERIES_COLOR,
    },
  ];

  return (
    <MetricDistribution
      ariaLabel="Blocks with blobs and without blobs"
      unit="blocks"
      // The legend shows the amounts, the same as the other bars. The
      // tooltip of a part then shows its amount and its share.
      parts={parts.map((part) => ({
        ...part,
        legendValue: formatNumber(part.value),
      }))}
    />
  );
}

/**
 * The first card of the tab. When the stats have the number of all the
 * blocks, it shows that number, and a bar with the blocks with blobs and
 * without blobs. If not, it shows only the blocks with blobs, as before the
 * stats had the number of all the blocks.
 */
function buildBlocksCard(metrics?: AggregatedMetrics): MetricsSectionCard {
  const hasAllBlocks = !metrics || !!metrics.totalChainBlocks;

  return hasAllBlocks
    ? {
        name: "Total Blocks",
        description:
          "The number of blocks, with or without blobs. The bar shows the blocks that contain blob transactions and the blocks with no blobs. A missed slot has no block.",
        metric: { primary: { value: metrics?.totalChainBlocks } },
        footer: <BlocksDistribution metrics={metrics} />,
      }
    : {
        name: "Blocks with Blobs",
        description: "The number of blocks that contain blob transactions.",
        metric: { primary: { value: metrics?.totalBlocks } },
        // The card keeps its place when the number of all the blocks is not
        // known.
        hasBar: true,
      };
}

// The text of the cards on a detail page: what the markers show.
const MARKERS_TEXT =
  "The markers show the lowest and the highest averages of one period of the time frame.";

const PER_BLOCK_AVERAGES: PerBlockAverage[] = [
  {
    page: "avg-blobs-per-block",
    name: "Avg. Blobs per Block",
    noun: "blobs",
    text: "All the blocks count, with or without blobs. A missed slot has no block. The bar goes from no blobs to the maximum number that a block allows.",
    total: "totalBlobs",
    divisor: "totalChainBlocks",
    periodMetric: "blobsPerBlock",
    Chart: AvgBlobsPerBlockChart,
    // A fork changes the number of blobs that a block allows.
    hasForkMarkers: true,
    renderBar: (options) => (
      <LimitRangeBar
        {...options}
        noun="blobs"
        min={{ value: 0, detail: "A block can have no blobs." }}
        maxDetail="The blob gas limit of a block, in blobs."
      />
    ),
  },
  {
    page: "avg-blob-txs-per-block",
    name: "Avg. Blob Txs per Block",
    noun: "blob transactions",
    text: "Only the blocks that contain blobs count. The bar goes from one blob transaction to the maximum number that a block allows.",
    total: "totalTransactions",
    divisor: "totalBlocks",
    periodMetric: "blobTxsPerBlock",
    Chart: AvgBlobTxsPerBlockChart,
    renderBar: (options) => (
      <LimitRangeBar
        {...options}
        noun="blob transactions"
        min={{
          value: 1,
          detail: "A block with blobs has one blob transaction or more.",
        }}
        maxDetail="Each blob transaction has one blob or more."
      />
    ),
  },
];

type Source = Record<string, unknown[] | undefined>;

function isPresent(value: unknown) {
  return value !== null && value !== undefined;
}

function divide(total?: number, blocks?: number) {
  return total !== undefined && blocks ? total / blocks : undefined;
}

/**
 * The average of a total in a block of the time frame: the total of all the
 * periods divided by all their blocks. A period with no number of blocks is
 * not used, because its total has no divisor. The dataset is network-wide,
 * so the filters do not change the average.
 */
function getTimeFrameAverage(
  dataset: TimeseriesDataset | undefined,
  total: Total,
  divisor: Divisor
) {
  const source = dataset?.source as unknown as Source | undefined;
  const totals = source?.[total] ?? [];
  let sum = 0;
  let blocks = 0;

  (source?.[divisor] ?? []).forEach((periodBlocks, i) => {
    if (isPresent(periodBlocks) && isPresent(totals[i])) {
      sum += Number(totals[i]);
      blocks += Number(periodBlocks);
    }
  });

  return divide(sum, blocks);
}

/**
 * The maximum number of blobs that a block allows in the periods of a
 * dataset: the blob gas limit of a block divided by the blob gas of a blob.
 * When a fork changes the limit in the periods, the highest limit is used.
 */
function getMaxBlobsPerBlock(
  dataset: TimeseriesDataset | undefined,
  gasPerBlob: bigint | undefined
) {
  const source = dataset?.source as unknown as Source | undefined;
  const limits = source?.totalBlobGasLimit ?? [];
  let max: number | undefined;

  if (!gasPerBlob) {
    return undefined;
  }

  (source?.totalChainBlocks ?? []).forEach((blocks, i) => {
    if (!isPresent(limits[i]) || !Number(blocks)) {
      return;
    }

    const blobs = Math.round(
      Number(limits[i]) / Number(blocks) / Number(gasPerBlob)
    );

    max = max === undefined ? blobs : Math.max(max, blobs);
  });

  return max;
}

/**
 * The values of the per-block cards. The overview shows the all-time
 * averages. A detail page shows the averages of the time frame, and the
 * lowest and the highest averages of one period.
 */
function usePerBlockValues({
  variant,
  metrics,
  global,
}: StatsSectionProps): PerBlockValues[] {
  const dataset =
    variant === "detail" ? toSingleDataset(global.datasets) : undefined;

  return useMemo(
    () =>
      PER_BLOCK_AVERAGES.map(({ total, divisor, periodMetric }) =>
        variant === "detail"
          ? {
              average: getTimeFrameAverage(dataset, total, divisor),
              extremes:
                dataset &&
                getPeriodValueExtremes(
                  addComputedColumns(dataset, [periodMetric]),
                  periodMetric
                ),
            }
          : { average: divide(metrics?.[total], metrics?.[divisor]) }
      ),
    [variant, metrics, dataset]
  );
}

function getBlocksViews(
  { variant, metrics, global, isFiltered, markers }: StatsSectionProps,
  perBlockValues: PerBlockValues[],
  maxBlobsPerBlock: number | undefined
): StatsChartView[] {
  const isDetail = variant === "detail";

  return [
    {
      page: "total-blocks",
      cards: [markNetworkWide(buildBlocksCard(metrics), isFiltered)],
      chart: (
        <TotalBlocksChart
          {...buildChartProps(variant, global, "total-blocks")}
        />
      ),
    },
    ...PER_BLOCK_AVERAGES.map(
      ({ page, name, noun, text, Chart, hasForkMarkers, renderBar }, i) => {
        const footer = renderBar({
          ...perBlockValues[i],
          // The blob limit and the periods come from the data of the chart.
          isLoading: global.isLoading,
          maxBlobsPerBlock,
        });

        return {
          page,
          cards: [
            markNetworkWide(
              {
                name,
                description: isDetail
                  ? `The average number of ${noun} in a block of the time frame. ${text} ${MARKERS_TEXT}`
                  : `The average number of ${noun} in a block, for all time. ${text}`,
                metric: {
                  primary: {
                    value: perBlockValues[i]?.average,
                    numberFormatOpts: AVERAGE_FORMAT,
                  },
                },
                footer,
                // The card stays with the bar cards when its bar has no data.
                hasBar: true,
              },
              isFiltered
            ),
          ],
          chart: (
            <Chart
              {...buildChartProps(variant, global, page)}
              markers={hasForkMarkers ? markers : undefined}
            />
          ),
        };
      }
    ),
  ];
}

/**
 * The blocks that contain blob transactions, and the average number of blobs
 * and of blob transactions in a block. The numbers are the same for all the
 * network, so a filter does not change them.
 */
export const BlocksTab: FC<StatsSectionProps> = function (props) {
  const { global, gasPerBlob } = props;
  const perBlockValues = usePerBlockValues(props);
  const maxBlobsPerBlock = useMemo(
    () => getMaxBlobsPerBlock(toSingleDataset(global.datasets), gasPerBlob),
    [global.datasets, gasPerBlob]
  );

  return (
    <StatsViewsLayout
      section={props}
      views={getBlocksViews(props, perBlockValues, maxBlobsPerBlock)}
    />
  );
};

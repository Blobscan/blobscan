import { formatEther } from "viem";

import { formatWei, prettyFormatWei } from "@blobscan/eth-format";

import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import type { MetricDistributionPart } from "~/components/Cards/MetricDistribution";
import { formatSeriesName } from "~/components/Charts/ChartBase/helpers/formatters";
import {
  DEFAULT_SERIES_COLOR,
  getDimensionColor,
} from "~/components/Charts/ChartBase/helpers/series";
import {
  BLOB_FEE_COLOR,
  EXECUTION_BASE_FEE_COLOR,
  PRIORITY_FEE_COLOR,
} from "~/components/TimeseriesCharts/colors";
import {
  isRollupDatasetId,
  parseDatasetId,
} from "~/components/TimeseriesCharts/helpers";
import { CATEGORY_COLORS } from "~/defintions/categories";
import { formatEthFiatPrice } from "~/utils";
import type { StatsVariant } from "../types";
import type { DimensionFee, FeeTotals } from "./fees";

type PartName = Pick<MetricDistributionPart, "label" | "color">;

const FEE_PARTS = [
  {
    key: "executionBase",
    label: "Execution base",
    color: EXECUTION_BASE_FEE_COLOR,
  },
  { key: "priority", label: "Priority", color: PRIORITY_FEE_COLOR },
  { key: "blob", label: "Blob", color: BLOB_FEE_COLOR },
] as const satisfies readonly (PartName & { key: keyof FeeTotals["parts"] })[];

const NO_EXECUTION_FEE_DATA = (
  <div className="text-sm text-contentTertiary-light dark:text-contentTertiary-dark">
    No execution fee data
  </div>
);

/**
 * A part of a fee bar. The legend shows the amount in ether. The tooltip
 * shows the full amount, and the USD value when the network has an ETH price
 * and the value is known.
 */
function toFeePart(
  part: PartName,
  { eth, usd }: { eth?: bigint | null; usd?: number | null },
  hasEthPrice?: boolean
): MetricDistributionPart {
  const wei = eth ?? BigInt(0);

  return {
    ...part,
    value: Number(formatEther(wei)),
    legendValue: prettyFormatWei(wei, { toUnit: "ether" }),
    tooltipValue: formatWei(wei, { toUnit: "ether" }),
    secondaryValue:
      hasEthPrice && usd !== undefined && usd !== null
        ? formatEthFiatPrice(usd)
        : undefined,
  };
}

/**
 * A bar with each part of the total fee: the execution base fee, the
 * priority fee and the blob fee. The legend shows the amount of each part in
 * ether. The tooltip shows the full amount, the USD value when the network
 * has an ETH price, and the share of the total.
 */
export function FeeTypeDistribution({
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
      parts={FEE_PARTS.map(({ key, label, color }) =>
        toFeePart(
          { label, color },
          { eth: parts[key], usd: partsUsd[key] },
          hasEthPrice
        )
      )}
    />
  );
}

/**
 * The maximum number of rollups with their own segment in the rollup bar. A
 * network can have tens of rollups, and a bar with a segment for each one is
 * not easy to read. The rollups with the largest fees have their own
 * segment (see also MIN_ROLLUP_SEGMENT_PERCENT), and one segment adds the fees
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
 * The minimum share of the total fees, in percent, that gives a rollup its
 * own segment in the rollup bar. A segment with a smaller share is too thin
 * to see and to point at. On mainnet, about 13 of 70 rollups have 1% or more
 * of the all-time fees.
 */
const MIN_ROLLUP_SEGMENT_PERCENT = BigInt(1);

/** The number of legend items of the placeholder of the rollup bar. */
const ROLLUP_BAR_SKELETON_PART_COUNT = 4;

/** The name and the color of a category or rollup, the same as in the charts. */
function getDatasetPartName(id: DimensionFee["id"]): PartName {
  const dimension = parseDatasetId(id);
  const color = (themeMode: "light" | "dark") =>
    (dimension && getDimensionColor(dimension, themeMode)) ??
    DEFAULT_SERIES_COLOR;

  return {
    label: formatSeriesName(
      dimension && "name" in dimension ? dimension.name : id
    ),
    color: { light: color("light"), dark: color("dark") },
  };
}

/** Adds the fees. The USD sum is not known when no fee has a USD value. */
function sumFees(fees: DimensionFee[]) {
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
export function FeesByRollupDistribution({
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
      <MetricDistributionSkeleton partCount={ROLLUP_BAR_SKELETON_PART_COUNT} />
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
  const total = sumFees(fees).eth;
  // A rollup has its own segment when its share is large enough to see, up
  // to the maximum number of rollups. The comparison uses integers, because
  // a number does not hold an amount in wei exactly.
  const largeRollups = rollups
    .filter(
      ({ eth }) =>
        (eth ?? BigInt(0)) * BigInt(100) >= total * MIN_ROLLUP_SEGMENT_PERCENT
    )
    .slice(0, MAX_BAR_ROLLUPS[variant]);
  // A group of one is not a group: that rollup has its own segment. Thus
  // the bar can show one rollup more than the maximum number.
  const shownRollups =
    rollups.length - largeRollups.length === 1 ? rollups : largeRollups;
  const groupedRollups = rollups.slice(shownRollups.length);
  const toDatasetPart = (fee: DimensionFee) =>
    toFeePart(getDatasetPartName(fee.id), fee, hasEthPrice);

  return (
    <MetricDistribution
      ariaLabel="Total fees by rollup"
      unit="Ether"
      legendLayout="row"
      parts={[
        ...shownRollups.map(toDatasetPart),
        ...(groupedRollups.length
          ? [
              toFeePart(
                {
                  label: shownRollups.length
                    ? `${groupedRollups.length} more rollups`
                    : `${groupedRollups.length} rollups`,
                  // The color of the rollup category in the charts.
                  color: CATEGORY_COLORS.rollup,
                },
                sumFees(groupedRollups),
                hasEthPrice
              ),
            ]
          : []),
        ...categories.map(toDatasetPart),
      ]}
    />
  );
}

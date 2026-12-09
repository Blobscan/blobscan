import { useMemo } from "react";

import {
  addComputedColumns,
  BYTES_PER_KIB,
  combineDatasets,
} from "~/components/TimeseriesCharts/helpers";
import type {
  DatasetId,
  DerivedMetric,
  TimeseriesDataset,
} from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesMetric } from "~/types";
import { performDiv } from "~/utils";
import type { DimensionMetrics, StatsQuery } from "../types";
import type { AggregatedMetrics } from "./metrics";
import { getPeriodValueExtremes } from "./periods";
import type { PeriodValueExtremes } from "./periods";

/**
 * The value of a card. Undefined while the metrics load. Null when the value
 * is not known, for example when a period has no execution fee data.
 */
export type CardValue<T> = T | null | undefined;

/**
 * An amount in wei, and the same amount in USD. An average in wei is a
 * number, because it can have decimals.
 */
export type FeeAmount = {
  eth: CardValue<bigint | number>;
  usd: CardValue<number>;
};

export type FeeTotals = {
  /** The blob fee, the execution base fee and the priority fee. */
  parts: {
    blob: CardValue<bigint>;
    executionBase: CardValue<bigint>;
    priority: CardValue<bigint>;
  };
  /** The USD values of the parts. */
  partsUsd: {
    blob: CardValue<number>;
    executionBase: CardValue<number>;
    priority: CardValue<number>;
  };
  /** The blob fee and the execution fee. */
  total: FeeAmount;
  /** The fees that the protocol burns: the blob fee and the base fee. */
  burned: FeeAmount;
  /** The average total fee of a transaction. */
  avgPerTx: FeeAmount;
  /** The cost of the blob data as calldata, minus the blob fee. */
  calldataSavings: FeeAmount;
  /** The part of the blob fee that paid for unused blob space. */
  wastedBlobFees: FeeAmount;
  /** The average blob fee of a blob. */
  costPerBlob: FeeAmount;
  /** The blob fee of a KiB of blob data. The unused space is not in it. */
  costPerKib: FeeAmount;
  /** The maximum blob fee that the senders set, divided by the blob fee. */
  blobFeeHeadroom: CardValue<number>;
};

/**
 * The card value of a metric: undefined while the metrics load, and null when
 * the metrics have no value.
 */
function cardValue<T>(
  metrics: AggregatedMetrics | undefined,
  value?: T
): CardValue<T> {
  return metrics ? value ?? null : undefined;
}

/** Applies `fn` to a known value. A value that loads or is not known stays. */
function mapKnown<T, R>(
  value: CardValue<T>,
  fn: (value: T) => R
): CardValue<R> {
  if (value === undefined) {
    return undefined;
  }

  return value === null ? null : fn(value);
}

/**
 * Adds the amounts. The sum loads while one amount loads, and it is not
 * known when one amount is not known.
 */
function sumEth(values: CardValue<bigint>[]): CardValue<bigint> {
  if (values.some((v) => v === undefined)) {
    return undefined;
  }

  return values.some((v) => v === null)
    ? null
    : (values as bigint[]).reduce((acc, v) => acc + v, BigInt(0));
}

/**
 * Adds the USD amounts of fees. `eth` is the sum of the same fees in wei.
 * When it is not known, the USD sum is not known either. A USD amount that
 * is not known adds nothing: no transaction of these fees has an ETH/USD
 * price. When no amount is known, the sum is not known.
 */
function sumUsd(
  eth: CardValue<bigint>,
  values: CardValue<number>[]
): CardValue<number> {
  if (eth === undefined || values.some((v) => v === undefined)) {
    return undefined;
  }

  const known = values.filter((v): v is number => v !== null);

  return eth === null || !known.length
    ? null
    : known.reduce((acc, v) => acc + v, 0);
}

function divide(
  total: CardValue<bigint | number>,
  count: CardValue<number>
): CardValue<number> {
  if (total === undefined || count === undefined) {
    return undefined;
  }

  if (total === null || !count) {
    return null;
  }

  return typeof total === "bigint"
    ? performDiv(total, BigInt(count))
    : total / count;
}

function subtract<T extends bigint | number>(
  a: CardValue<T>,
  b: CardValue<T>
): CardValue<T> {
  if (a === undefined || b === undefined) {
    return undefined;
  }

  return a === null || b === null ? null : ((a - b) as T);
}

/**
 * The part of the blob fee that paid for unused blob space, the same as on
 * the address page: the blob fee multiplied by the unused part of the blob
 * size. Each blob costs the same, whether it is full or not.
 */
function getWastedBlobFees(
  metrics: AggregatedMetrics | undefined,
  blob: CardValue<bigint>,
  blobUsd: CardValue<number>
): FeeAmount {
  const size = cardValue(metrics, metrics?.totalBlobSize);
  const usage = cardValue(metrics, metrics?.totalBlobUsageSize);

  if (blob === undefined || size === undefined || usage === undefined) {
    return { eth: undefined, usd: undefined };
  }

  if (blob === null || size === null || usage === null || !size) {
    return { eth: null, usd: null };
  }

  const unused = size - usage;

  return {
    eth: (blob * unused) / size,
    usd: mapKnown(blobUsd, (fee) => (fee * Number(unused)) / Number(size)),
  };
}

/** The fee values of the cards of the Fees section. */
export function getFeeTotals(metrics?: AggregatedMetrics): FeeTotals {
  const blob = cardValue(metrics, metrics?.totalBlobBaseFee);
  const executionBase = cardValue(metrics, metrics?.totalExecutionBaseFee);
  const priority = cardValue(metrics, metrics?.totalPriorityFee);
  const blobUsd = cardValue(metrics, metrics?.totalBlobBaseFeeUsd);
  const executionBaseUsd = cardValue(
    metrics,
    metrics?.totalExecutionBaseFeeUsd
  );
  const priorityUsd = cardValue(metrics, metrics?.totalPriorityFeeUsd);

  const blobs = cardValue(metrics, metrics?.totalBlobs);
  const usage = cardValue(metrics, metrics?.totalBlobUsageSize);
  const usageBytes = mapKnown(usage, Number);

  const totalEth = sumEth([blob, executionBase, priority]);
  const burnedEth = sumEth([blob, executionBase]);
  const total = {
    eth: totalEth,
    usd: sumUsd(totalEth, [blobUsd, executionBaseUsd, priorityUsd]),
  };

  return {
    parts: { blob, executionBase, priority },
    partsUsd: {
      blob: blobUsd,
      executionBase: executionBaseUsd,
      priority: priorityUsd,
    },
    total,
    burned: {
      eth: burnedEth,
      usd: sumUsd(burnedEth, [blobUsd, executionBaseUsd]),
    },
    avgPerTx: {
      eth: divide(total.eth, cardValue(metrics, metrics?.totalTransactions)),
      // A transaction with no ETH/USD price is not in the USD total.
      usd: divide(
        total.usd,
        cardValue(metrics, metrics?.totalUsdPricedTransactions)
      ),
    },
    wastedBlobFees: getWastedBlobFees(metrics, blob, blobUsd),
    // The USD forms divide by all the blobs and all the data. A blob with no
    // ETH/USD price makes them a little too small.
    costPerBlob: {
      eth: divide(blob, blobs),
      usd: divide(blobUsd, blobs),
    },
    // The fee of a byte, multiplied by the bytes of a KiB. The count of
    // KiB is not always an integer, so the fee is not divided by it.
    costPerKib: {
      eth: divide(
        mapKnown(blob, (fee) => fee * BigInt(BYTES_PER_KIB)),
        usageBytes
      ),
      usd: divide(
        mapKnown(blobUsd, (fee) => fee * BYTES_PER_KIB),
        usageBytes
      ),
    },
    blobFeeHeadroom: divide(
      cardValue(metrics, metrics?.totalBlobMaxFee),
      mapKnown(blob, Number)
    ),
    calldataSavings: {
      eth: subtract(cardValue(metrics, metrics?.totalBlobAsCalldataFee), blob),
      usd: subtract(
        cardValue(metrics, metrics?.totalBlobAsCalldataFeeUsd),
        blobUsd
      ),
    },
  };
}

/** The total fee of one category or rollup. */
export type DimensionFee = {
  /** The id of the dataset of the category or rollup. */
  id: DatasetId;
  /** The total fee in wei. Null when the execution fees are not known. */
  eth: bigint | null;
  /** The total fee in USD. Null when it is not known. */
  usd: number | null;
};

const OTHER_CATEGORY_DATASET_ID = "category-other" satisfies DatasetId;

/**
 * The total fee of each category and rollup that has blob fees: the blob fee
 * and the execution fee. The largest fee is first, and the "other" category
 * is last. A row with no blob fees has no blob transactions, so it is not in
 * the list. Undefined while the metrics load.
 */
export function getDimensionFees(
  dimensions?: DimensionMetrics[]
): DimensionFee[] | undefined {
  return dimensions
    ?.flatMap(({ id, metrics }) => {
      const { parts, total } = getFeeTotals(metrics);

      return parts.blob
        ? [
            {
              id,
              eth: typeof total.eth === "bigint" ? total.eth : null,
              usd: total.usd ?? null,
            },
          ]
        : [];
    })
    .sort((a, b) => {
      const isOtherA = a.id === OTHER_CATEGORY_DATASET_ID;
      const isOtherB = b.id === OTHER_CATEGORY_DATASET_ID;

      if (isOtherA !== isOtherB) {
        return isOtherA ? 1 : -1;
      }

      const feeA = a.eth ?? BigInt(0);
      const feeB = b.eth ?? BigInt(0);

      return feeA === feeB ? 0 : feeA > feeB ? -1 : 1;
    });
}

/** The columns of the fee charts that use the sum of the selection. */
export const FEE_SELECTION_METRICS = [
  "totalTransactions",
  "totalBlobBaseFee",
  "totalExecutionBaseFee",
  "totalPriorityFee",
  "totalMaxBlobGasFee",
  "totalBlobs",
  "totalBlobSize",
  "totalBlobUsageSize",
  "totalBlobMaxFee",
  "totalBlobAsCalldataFee",
] as const satisfies readonly TimeseriesMetric[];

/** The USD columns of the fee charts that use the sum of the selection. */
export const FEE_SELECTION_USD_METRICS = [
  "totalUsdPricedTransactions",
  "totalBlobBaseFeeUsd",
  "totalExecutionBaseFeeUsd",
  "totalPriorityFeeUsd",
  "totalBlobAsCalldataFeeUsd",
] as const satisfies readonly TimeseriesMetric[];

function toArray(datasets?: TimeseriesDataset | TimeseriesDataset[]) {
  if (!datasets) {
    return undefined;
  }

  return Array.isArray(datasets) ? datasets : [datasets];
}

/**
 * The data of the fee charts that show the selected categories and rollups
 * as one value: one dataset that adds their fees in each period. A period
 * where one selected row has no execution fee data has no execution fee.
 */
export function useFeeSelectionQuery({
  datasets,
  isLoading,
}: StatsQuery): StatsQuery {
  return useMemo(() => {
    const selection = toArray(datasets);

    return {
      datasets: selection
        ? combineDatasets(selection, [
            ...FEE_SELECTION_METRICS,
            ...FEE_SELECTION_USD_METRICS,
          ])
        : undefined,
      isLoading,
    };
  }, [datasets, isLoading]);
}

/**
 * The periods with the lowest and the highest values of an average of the
 * selection, for example the average fee per transaction. It uses the
 * dataset of useFeeSelectionQuery.
 */
export function getAverageExtremes(
  selection: TimeseriesDataset | TimeseriesDataset[] | undefined,
  metric: DerivedMetric
): PeriodValueExtremes | undefined {
  const dataset = Array.isArray(selection) ? selection[0] : selection;

  return dataset
    ? getPeriodValueExtremes(addComputedColumns(dataset, [metric]), metric)
    : undefined;
}

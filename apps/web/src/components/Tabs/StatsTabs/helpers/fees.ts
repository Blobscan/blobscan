import { useMemo } from "react";

import {
  addDerivedColumns,
  combineDatasets,
} from "~/components/TimeseriesCharts/helpers";
import type {
  DerivedMetric,
  TimeseriesDataset,
} from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesMetric } from "~/types";
import { performDiv } from "~/utils";
import type { StatsQuery } from "../types";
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

const BYTES_PER_KIB = 1024;

function loaded<T>(metrics: AggregatedMetrics | undefined, value?: T) {
  return metrics ? value ?? null : undefined;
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
  const size = loaded(metrics, metrics?.totalBlobSize);
  const usage = loaded(metrics, metrics?.totalBlobUsageSize);

  if (blob === undefined || size === undefined || usage === undefined) {
    return { eth: undefined, usd: undefined };
  }

  if (blob === null || size === null || usage === null || !size) {
    return { eth: null, usd: null };
  }

  const unused = size - usage;

  return {
    eth: (blob * unused) / size,
    usd:
      blobUsd === undefined || blobUsd === null
        ? blobUsd
        : (blobUsd * Number(unused)) / Number(size),
  };
}

/** The fee values of the cards of the Fees section. */
export function getFeeTotals(metrics?: AggregatedMetrics): FeeTotals {
  const blob = loaded(metrics, metrics?.totalBlobBaseFee);
  const executionBase = loaded(metrics, metrics?.totalExecutionBaseFee);
  const priority = loaded(metrics, metrics?.totalPriorityFee);
  const blobUsd = loaded(metrics, metrics?.totalBlobBaseFeeUsd);
  const executionBaseUsd = loaded(metrics, metrics?.totalExecutionBaseFeeUsd);
  const priorityUsd = loaded(metrics, metrics?.totalPriorityFeeUsd);

  const blobs = loaded(metrics, metrics?.totalBlobs);
  const usage = loaded(metrics, metrics?.totalBlobUsageSize);
  const usageBytes =
    usage === undefined || usage === null ? usage : Number(usage);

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
      eth: divide(total.eth, loaded(metrics, metrics?.totalTransactions)),
      // A transaction with no ETH/USD price is not in the USD total.
      usd: divide(
        total.usd,
        loaded(metrics, metrics?.totalUsdPricedTransactions)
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
        blob === undefined || blob === null
          ? blob
          : blob * BigInt(BYTES_PER_KIB),
        usageBytes
      ),
      usd: divide(
        blobUsd === undefined || blobUsd === null
          ? blobUsd
          : blobUsd * BYTES_PER_KIB,
        usageBytes
      ),
    },
    blobFeeHeadroom: divide(
      loaded(metrics, metrics?.totalBlobMaxFee),
      blob === undefined || blob === null ? blob : Number(blob)
    ),
    calldataSavings: {
      eth: subtract(loaded(metrics, metrics?.totalBlobAsCalldataFee), blob),
      usd: subtract(
        loaded(metrics, metrics?.totalBlobAsCalldataFeeUsd),
        blobUsd
      ),
    },
  };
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
    ? getPeriodValueExtremes(addDerivedColumns(dataset, [metric]), metric)
    : undefined;
}

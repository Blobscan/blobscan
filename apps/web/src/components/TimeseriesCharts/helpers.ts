import type {
  TimeseriesData,
  TimeseriesMetric,
  Chartable,
  NullableElements,
  Category,
  Rollup,
  Prettify,
  TimeseriesDimension,
  TimeseriesGranularity,
} from "~/types";
import type { Numerish } from "~/utils";
import type { Axis } from "../Charts/ChartBase";
import { BLOB_USAGE_SHARE_METRICS } from "./blob-usage-ranges";

/**
 * Aggregates the values of the series at one timestamp. A missing value
 * counts as zero. For example, a rollup has no value before its first day.
 */
export function aggregateValues(
  values: (Numerish | null | undefined)[],
  type: Axis["type"]
): number {
  if (!values.length) {
    return 0;
  }

  const normalizedValues = values.map((v) => Number(v ?? 0));

  switch (type) {
    case "count": {
      return normalizedValues.reduce((acc, value) => acc + value, 0);
    }
    case "average": {
      const total = normalizedValues.reduce((acc, value) => acc + value, 0);
      return total / values.length;
    }
    default:
      throw new Error(`Aggregation type "${type}" not supported`);
  }
}

type MetricDefinitions<T extends TimeseriesData> =
  T["series"][number]["metrics"];

type MetricDefinitionOf<
  T extends TimeseriesData,
  K extends keyof MetricDefinitions<T>
> = MetricDefinitions<T>[K];

/**
 * "combined" is the dataset that adds the values of all the datasets of a
 * chart (see combineDatasets).
 */
export type DatasetId =
  | "global"
  | "combined"
  | `category-${Category}`
  | `rollup-${Rollup}`;

export type TimeseriesDataset<T extends TimeseriesData = TimeseriesData> =
  Prettify<{
    id: DatasetId;
    /**
     * The length of each period. Each timestamp is the start of a period.
     */
    granularity?: TimeseriesGranularity;
    /**
     * The current period when the data includes it. The current period is not
     * complete, so its values are partial.
     */
    currentPeriod?: T["currentPeriod"];
    source: {
      timestamp: Date[];
    } & {
      [K in keyof MetricDefinitions<T>]: NullableElements<
        Chartable<MetricDefinitions<T>[K]>
      >;
    };
  }>;

/** The start of the id of the dataset of one rollup. */
const ROLLUP_DATASET_ID_PREFIX = "rollup-";

/**
 * The id of the dataset of the rollup category: all the rollups together. It
 * is not the dataset of one rollup.
 */
export const ROLLUP_CATEGORY_DATASET_ID = "category-rollup" satisfies DatasetId;

/** The id of the dataset of the "other" category. */
export const OTHER_CATEGORY_DATASET_ID = "category-other" satisfies DatasetId;

/** Gives the id of the dataset of a dimension. */
export function toDatasetId(dimension: TimeseriesDimension): DatasetId {
  return (
    dimension.type === "global"
      ? "global"
      : `${dimension.type}-${dimension.name}`
  ) as DatasetId;
}

/**
 * Gives the dimension of the id of a dataset, or of a series. Undefined when
 * the id is not the id of a dimension, for example "combined".
 */
export function parseDatasetId(id: string): TimeseriesDimension | undefined {
  if (id === "global") {
    return { type: "global" } as TimeseriesDimension;
  }

  // The name of a dimension can have a hyphen.
  const separator = id.indexOf("-");
  const type = id.slice(0, separator);

  return type === "category" || type === "rollup"
    ? ({ type, name: id.slice(separator + 1) } as TimeseriesDimension)
    : undefined;
}

/** True for the id of the dataset, or of the series, of one rollup. */
export function isRollupDatasetId(id: unknown) {
  return typeof id === "string" && id.startsWith(ROLLUP_DATASET_ID_PREFIX);
}

/** The dataset of a query for all the network: the first dataset. */
export function toSingleDataset(
  datasets?: TimeseriesDataset | TimeseriesDataset[]
): TimeseriesDataset | undefined {
  return Array.isArray(datasets) ? datasets[0] : datasets;
}

function padSeries<S extends (string | number | null)[]>(
  series: S,
  offset: number,
  totalLength: number
): Array<S[number] | null> {
  const left = Math.max(0, offset);
  const right = Math.max(0, totalLength - (offset + series.length));

  return [
    ...Array.from({ length: left }, () => null),
    ...series,
    ...Array.from({ length: right }, () => null),
  ];
}

export function transformToDatasets<T extends TimeseriesData>({
  series,
  timestamps,
  granularity,
  currentPeriod,
}: T): TimeseriesDataset<T>[] {
  const allEmptySeries = series.every((s) => s.startTimestampIdx === undefined);

  if (allEmptySeries) {
    return [];
  }

  const datesets = series.map(({ dimension, metrics, startTimestampIdx }) => {
    const paddedMetrics = Object.entries(metrics).reduce(
      (acc, [metricName, metricValues]) => {
        const metricName_ = metricName as keyof MetricDefinitions<T>;
        const offset = startTimestampIdx ?? 0;
        const totalLength = timestamps.length;

        const sample = metricValues.find((v) => v !== null && v !== undefined);

        const metricValues_ = (
          typeof sample === "bigint"
            ? metricValues.map((v) => v?.toString() ?? null)
            : metricValues
        ) as (string | number | null)[];

        acc[metricName_] = padSeries(
          metricValues_,
          offset,
          totalLength
        ) as NullableElements<
          Chartable<MetricDefinitionOf<T, typeof metricName_>>
        >;

        return acc;
      },
      {} as {
        [K in keyof MetricDefinitions<T>]: NullableElements<
          Chartable<MetricDefinitions<T>[K]>
        >;
      }
    );

    return {
      id: toDatasetId(dimension),
      granularity,
      currentPeriod,
      source: {
        timestamp: timestamps,
        ...paddedMetrics,
      },
    };
  });

  return datesets;
}

/**
 * Metrics that the API does not return. A chart calculates each one as the
 * sum of other metrics of its dataset. A value is null when one of the parts
 * is null. For example, the total fee of a period with no execution fee data
 * is null, not only the blob fee.
 */
export const SUM_METRICS = {
  // The execution fee: the execution base fee and the priority fee.
  totalExecutionFee: ["totalExecutionBaseFee", "totalPriorityFee"],
  totalExecutionFeeUsd: ["totalExecutionBaseFeeUsd", "totalPriorityFeeUsd"],
  // The total fee: the blob fee and the execution fee.
  totalFee: ["totalBlobBaseFee", "totalExecutionBaseFee", "totalPriorityFee"],
  totalFeeUsd: [
    "totalBlobBaseFeeUsd",
    "totalExecutionBaseFeeUsd",
    "totalPriorityFeeUsd",
  ],
} as const satisfies Record<string, readonly TimeseriesMetric[]>;

export type SumMetric = keyof typeof SUM_METRICS;

/**
 * Metrics that the API does not return. A chart calculates each one from two
 * metrics of its dataset: the numerator divided by the denominator.
 */
export const DERIVED_METRICS = {
  // The database has no USD averages. The divisor is the count of the
  // transactions that have a USD fee, not totalTransactions: a transaction
  // with no ETH/USD price is not in totalBlobBaseFeeUsd.
  avgBlobBaseFeeUsd: {
    numerator: "totalBlobBaseFeeUsd",
    denominator: "totalUsdPricedTransactions",
  },
  // The API has avgBlobBaseFee only for the global dataset. This average
  // also works for the combined dataset of the categories and rollups.
  blobBaseFeePerTx: {
    numerator: "totalBlobBaseFee",
    denominator: "totalTransactions",
  },
  // The average total fee of a transaction.
  totalFeePerTx: {
    numerator: "totalFee",
    denominator: "totalTransactions",
  },
  totalFeeUsdPerTx: {
    numerator: "totalFeeUsd",
    denominator: "totalUsdPricedTransactions",
  },
  // The average execution fee of a transaction.
  executionFeePerTx: {
    numerator: "totalExecutionFee",
    denominator: "totalTransactions",
  },
  executionFeeUsdPerTx: {
    numerator: "totalExecutionFeeUsd",
    denominator: "totalUsdPricedTransactions",
  },
  // The average of the maximum fee per blob gas that the senders set.
  maxBlobGasFeePerTx: {
    numerator: "totalMaxBlobGasFee",
    denominator: "totalTransactions",
  },
  // The blob space utilization when the blob gas used is equal to the target:
  // the blob gas target divided by the blob gas limit. It changes only when a
  // fork changes the blob limits.
  blobSpaceUtilizationAtTarget: {
    numerator: "totalBlobGasTarget",
    denominator: "totalBlobGasLimit",
  },
  // The cost of the blob data as calldata, divided by the blob fee: how
  // many times less the blobs cost.
  blobSavingsRatio: {
    numerator: "totalBlobAsCalldataFee",
    denominator: "totalBlobBaseFee",
  },
  // The maximum blob fee that the senders set, divided by the blob fee that
  // they paid.
  blobFeeHeadroom: {
    numerator: "totalBlobMaxFee",
    denominator: "totalBlobBaseFee",
  },
  // The average number of blobs in a block. The divisor counts all the
  // blocks of the period, with or without blobs.
  blobsPerBlock: {
    numerator: "totalBlobs",
    denominator: "totalChainBlocks",
  },
  // The average number of blob transactions in a block that contains blobs.
  // It is 1 or more.
  blobTxsPerBlock: {
    numerator: "totalTransactions",
    denominator: "totalBlocks",
  },
  // The share of the blobs in each usage size range.
  ...BLOB_USAGE_SHARE_METRICS,
} as const satisfies Record<
  string,
  {
    numerator: TimeseriesMetric | SumMetric;
    denominator: TimeseriesMetric;
  }
>;

export type DerivedMetric = keyof typeof DERIVED_METRICS;

/** The values that a formula needs and that are not in the dataset. */
export type FormulaParams = {
  /** The blob gas of one blob, from the blob parameters of the chain. */
  gasPerBlob?: bigint;
};

type Formula = {
  columns: readonly TimeseriesMetric[];
  /** Gives the value from the values of the columns, in the same order. */
  compute: (values: number[], params: FormulaParams) => number | null;
};

export const BYTES_PER_KIB = 1024;

// The blob gas target of a block, in blobs: the blob gas target of all the
// blocks of the period divided by the number of blocks. It is not known
// without the blob gas of one blob.
function targetBlobsPerBlock(
  [target = 0, blocks = 0]: number[],
  { gasPerBlob }: FormulaParams
) {
  return blocks && gasPerBlob ? target / blocks / Number(gasPerBlob) : null;
}

function wastedBlobFee([fee = 0, size = 0, usage = 0]: number[]) {
  return size ? (fee * (size - usage)) / size : null;
}

// The wasted blob fee of a transaction. The last column is the count of the
// transactions.
function wastedBlobFeePerTx([fee = 0, size = 0, usage = 0, txs = 0]: number[]) {
  const wasted = wastedBlobFee([fee, size, usage]);

  return wasted === null || !txs ? null : wasted / txs;
}

function feePerKib([fee = 0, usage = 0]: number[]) {
  return usage ? (fee * BYTES_PER_KIB) / usage : null;
}

// The active addresses that are not new. It is not less than zero.
function countReturningAddresses([active = 0, newAddresses = 0]: number[]) {
  return Math.max(active - newAddresses, 0);
}

// The churned addresses as a negative value. Zero stays zero, not "-0".
function toNegativeCount([value = 0]: number[]) {
  return value ? -value : 0;
}

// The new addresses minus the churned addresses.
function countNetAddressGrowth([newAddresses = 0, churned = 0]: number[]) {
  return newAddresses - churned;
}

/**
 * The duplicated blobs: all the blobs minus the unique blobs. The value is
 * not less than zero.
 */
export function countDuplicatedBlobs(
  totalBlobs: number,
  totalUniqueBlobs: number
) {
  return Math.max(totalBlobs - totalUniqueBlobs, 0);
}

/**
 * Metrics that the API does not return, and that are not a sum or a
 * quotient of two metrics. A chart calculates each one from the columns of
 * its dataset. A value is null when one of the columns is null.
 */
export const FORMULA_METRICS = {
  // The number of blobs in a block that the protocol targets. A fork changes
  // it. The period of a fork has a value between the old and the new target.
  targetBlobsPerBlock: {
    columns: ["totalBlobGasTarget", "totalChainBlocks"],
    compute: targetBlobsPerBlock,
  },
  // The blocks with no blobs: all the blocks of the period minus the blocks
  // that contain blobs. It is not less than zero.
  blocksWithoutBlobs: {
    columns: ["totalChainBlocks", "totalBlocks"],
    compute: ([chainBlocks = 0, blobBlocks = 0]) =>
      Math.max(chainBlocks - blobBlocks, 0),
  },
  // The blobs that appeared before: all the blobs of the period minus the
  // blobs that first appear in it.
  totalDuplicatedBlobs: {
    columns: ["totalBlobs", "totalUniqueBlobs"],
    compute: ([blobs = 0, uniqueBlobs = 0]) =>
      countDuplicatedBlobs(blobs, uniqueBlobs),
  },
  // The cost of the blob data as calldata, minus the blob fee.
  totalTxFeesSaved: {
    columns: ["totalBlobAsCalldataFee", "totalBlobBaseFee"],
    compute: ([calldata = 0, blob = 0]) => calldata - blob,
  },
  totalTxFeesSavedUsd: {
    columns: ["totalBlobAsCalldataFeeUsd", "totalBlobBaseFeeUsd"],
    compute: ([calldata = 0, blob = 0]) => calldata - blob,
  },
  // The part of the blob fee that paid for unused blob space, the same as
  // the Wasted Blob Fees card.
  totalWastedBlobFee: {
    columns: ["totalBlobBaseFee", "totalBlobSize", "totalBlobUsageSize"],
    compute: wastedBlobFee,
  },
  totalWastedBlobFeeUsd: {
    columns: ["totalBlobBaseFeeUsd", "totalBlobSize", "totalBlobUsageSize"],
    compute: wastedBlobFee,
  },
  // The average wasted blob fee of a transaction. The USD form divides by
  // the transactions that have a USD fee (see avgBlobBaseFeeUsd).
  wastedBlobFeePerTx: {
    columns: [
      "totalBlobBaseFee",
      "totalBlobSize",
      "totalBlobUsageSize",
      "totalTransactions",
    ],
    compute: wastedBlobFeePerTx,
  },
  wastedBlobFeeUsdPerTx: {
    columns: [
      "totalBlobBaseFeeUsd",
      "totalBlobSize",
      "totalBlobUsageSize",
      "totalUsdPricedTransactions",
    ],
    compute: wastedBlobFeePerTx,
  },
  // The blob fee of a KiB of the data in the blobs. The unused blob space
  // is not in it.
  blobBaseFeePerKib: {
    columns: ["totalBlobBaseFee", "totalBlobUsageSize"],
    compute: feePerKib,
  },
  blobBaseFeeUsdPerKib: {
    columns: ["totalBlobBaseFeeUsd", "totalBlobUsageSize"],
    compute: feePerKib,
  },
  // The address flow of each role (see address-roles.ts). A returning
  // address is an active address that is not new. The churned addresses are
  // negative, so that their bars are under the axis. The churned values are
  // null for hours and for the current period, and so are their formulas.
  returningAddresses: {
    columns: ["totalActiveAddresses", "totalNewAddresses"],
    compute: countReturningAddresses,
  },
  returningSenders: {
    columns: ["totalActiveSenders", "totalUniqueSenders"],
    compute: countReturningAddresses,
  },
  returningReceivers: {
    columns: ["totalActiveReceivers", "totalUniqueReceivers"],
    compute: countReturningAddresses,
  },
  churnedAddressesFlow: {
    columns: ["totalChurnedAddresses"],
    compute: toNegativeCount,
  },
  churnedSendersFlow: {
    columns: ["totalChurnedSenders"],
    compute: toNegativeCount,
  },
  churnedReceiversFlow: {
    columns: ["totalChurnedReceivers"],
    compute: toNegativeCount,
  },
  netAddressGrowth: {
    columns: ["totalNewAddresses", "totalChurnedAddresses"],
    compute: countNetAddressGrowth,
  },
  netSenderGrowth: {
    columns: ["totalUniqueSenders", "totalChurnedSenders"],
    compute: countNetAddressGrowth,
  },
  netReceiverGrowth: {
    columns: ["totalUniqueReceivers", "totalChurnedReceivers"],
    compute: countNetAddressGrowth,
  },
} as const satisfies Record<string, Formula>;

export type FormulaMetric = keyof typeof FORMULA_METRICS;

/** A metric that a chart calculates from the other metrics of its dataset. */
export type ComputedMetric = DerivedMetric | SumMetric | FormulaMetric;

export type ChartMetric = TimeseriesMetric | ComputedMetric;

export function isDerivedMetric(metric: ChartMetric): metric is DerivedMetric {
  return metric in DERIVED_METRICS;
}

export function isSumMetric(metric: ChartMetric): metric is SumMetric {
  return metric in SUM_METRICS;
}

export function isFormulaMetric(metric: ChartMetric): metric is FormulaMetric {
  return metric in FORMULA_METRICS;
}

export function isComputedMetric(
  metric: ChartMetric
): metric is ComputedMetric {
  return (
    isDerivedMetric(metric) || isSumMetric(metric) || isFormulaMetric(metric)
  );
}

/**
 * The columns of a dataset, by metric name. Each column has one value for
 * each period.
 */
export type DatasetColumns = Record<string, unknown[] | undefined>;

/** The columns of a dataset. A dataset that is not there has no columns. */
export function getColumns(
  dataset: TimeseriesDataset | undefined
): DatasetColumns {
  return (dataset?.source ?? {}) as unknown as DatasetColumns;
}

function isMissing(value: unknown): value is null | undefined {
  return value === null || value === undefined;
}

/** True when a period has a value: the value is not null or undefined. */
export function isPresent(value: unknown) {
  return !isMissing(value);
}

function sum(values: number[]) {
  return values.reduce((acc, value) => acc + value, 0);
}

/**
 * The columns of a computed metric, and how to calculate its value from them.
 * A sum adds its parts. A derived metric divides its numerator by its
 * denominator, and its numerator can be a sum.
 */
function getFormula(metric: ComputedMetric): Formula {
  if (isSumMetric(metric)) {
    return { columns: SUM_METRICS[metric], compute: sum };
  }

  if (isFormulaMetric(metric)) {
    return FORMULA_METRICS[metric] as Formula;
  }

  const { numerator, denominator } = DERIVED_METRICS[metric] as {
    numerator: TimeseriesMetric | SumMetric;
    denominator: TimeseriesMetric;
  };
  const numeratorColumns = isSumMetric(numerator)
    ? SUM_METRICS[numerator]
    : [numerator];

  return {
    columns: [...numeratorColumns, denominator],
    compute: (values) => {
      const divisor = values[values.length - 1];

      return divisor ? sum(values.slice(0, -1)) / divisor : null;
    },
  };
}

function computeColumn(
  source: DatasetColumns,
  { columns, compute }: Formula,
  params: FormulaParams
) {
  const [first = []] = columns.map((column) => source[column] ?? []);

  return first.map((_, i) => {
    const values = columns.map((column) => source[column]?.[i]);

    return values.some(isMissing) ? null : compute(values.map(Number), params);
  });
}

/**
 * Adds a column to the dataset for each computed metric. A value is null when
 * one of its columns is null. A derived value is also null when the
 * denominator is zero. A formula value is null when a parameter that it needs
 * is not known.
 */
export function addComputedColumns(
  dataset: TimeseriesDataset,
  metrics: ComputedMetric[],
  params: FormulaParams = {}
) {
  const source = getColumns(dataset);
  const columns = Object.fromEntries(
    metrics.map((metric) => [
      metric,
      computeColumn(source, getFormula(metric), params),
    ])
  );

  return {
    ...dataset,
    source: { ...dataset.source, ...columns },
  } as TimeseriesDataset;
}

/** The dataset columns that a chart metric needs. */
export function getMetricColumns(metric: ChartMetric): TimeseriesMetric[] {
  return isComputedMetric(metric) ? [...getFormula(metric).columns] : [metric];
}

/**
 * The metrics that need data for all the transactions of a period, and the
 * ether metric that tells if a row has this data. When a row has
 * transactions but no ether value, the value is not known (see
 * docs/adr/0002-null-execution-fees-for-incomplete-periods.md). A sum that
 * does not include this row is too small, so the sum is not known either.
 *
 * A USD value is also null when no transaction of the row has an ETH/USD
 * price. That row adds nothing to the USD sum, the same as for the other USD
 * fees. Thus the ether value, not the USD value, tells if the data is there.
 */
const COMPLETE_DATA_METRICS: Partial<
  Record<TimeseriesMetric, TimeseriesMetric>
> = {
  totalExecutionBaseFee: "totalExecutionBaseFee",
  totalExecutionBaseFeeUsd: "totalExecutionBaseFee",
  totalPriorityFee: "totalPriorityFee",
  totalPriorityFeeUsd: "totalPriorityFee",
};

/**
 * True when a row has transactions in the period but not the data that a
 * metric needs for all its transactions (see COMPLETE_DATA_METRICS).
 */
export function isIncompleteValue(
  source: DatasetColumns,
  metric: string,
  index: number
) {
  const dataMetric = COMPLETE_DATA_METRICS[metric as TimeseriesMetric];

  return (
    dataMetric !== undefined &&
    isMissing(source[dataMetric]?.[index]) &&
    Number(source.totalTransactions?.[index] ?? 0) > 0
  );
}

/**
 * Makes one dataset that adds the values of the given columns of all the
 * datasets at each timestamp. A missing value counts as zero, but a column
 * with no value in any dataset stays null. A value that is not known in one
 * dataset (see isIncompleteValue) makes the sum null.
 */
export function combineDatasets(
  datasets: TimeseriesDataset[],
  columns: TimeseriesMetric[]
): TimeseriesDataset {
  const [first] = datasets;
  const timestamps = first?.source.timestamp ?? [];
  const sources = datasets.map(getColumns);
  const combinedColumns = Object.fromEntries(
    [...new Set(columns)].map((column) => [
      column,
      timestamps.map((_, i) => {
        if (sources.some((source) => isIncompleteValue(source, column, i))) {
          return null;
        }

        const values = sources
          .map((source) => source[column]?.[i])
          .filter((value) => value !== null && value !== undefined);

        return values.length
          ? values.reduce<number>((acc, value) => acc + Number(value), 0)
          : null;
      }),
    ])
  );

  return {
    id: "combined",
    granularity: first?.granularity,
    currentPeriod: first?.currentPeriod,
    source: { timestamp: timestamps, ...combinedColumns },
  } as TimeseriesDataset;
}

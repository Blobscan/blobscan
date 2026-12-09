import { ActiveAddressesChart } from "~/components/TimeseriesCharts/ActiveAddressesChart";
import { ActiveRollupsChart } from "~/components/TimeseriesCharts/ActiveRollupsChart";
import { ActiveSendersChart } from "~/components/TimeseriesCharts/ActiveSendersChart";
import { AddressFlowChart } from "~/components/TimeseriesCharts/AddressFlowChart";
import { AvgBlobTxsPerBlockChart } from "~/components/TimeseriesCharts/AvgBlobTxsPerBlockChart";
import { AvgBlobsPerBlockChart } from "~/components/TimeseriesCharts/AvgBlobsPerBlockChart";
import { BlocksChart } from "~/components/TimeseriesCharts/BlocksChart";
import { TotalAddressesChart } from "~/components/TimeseriesCharts/TotalAddressesChart";
import { TotalBlobGasUsedChart } from "~/components/TimeseriesCharts/TotalBlobGasUsedChart";
import { TotalDuplicatedBlobsChart } from "~/components/TimeseriesCharts/TotalDuplicatedBlobsChart";
import { TotalUniqueAddressesChart } from "~/components/TimeseriesCharts/TotalUniqueAddressesChart";
import { BLOB_SPACE_CAPACITY_METRICS } from "~/components/TimeseriesCharts/blob-space-capacity";
import { BLOB_USAGE_TOTAL_METRICS } from "~/components/TimeseriesCharts/blob-usage-ranges";
import type { TimeseriesMetric } from "~/types";
import { BLOB_CHART_METRICS } from "../BlobsChart";
import type { StatsVariant } from "../types";
import { SELECTION_BLOB_SPACE_METRICS } from "./datasets";
import { FEE_SELECTION_METRICS, FEE_SELECTION_USD_METRICS } from "./fees";
import {
  TIME_FRAME_CATEGORIZED_METRICS,
  TIME_FRAME_GLOBAL_METRICS,
} from "./metrics";

type Metrics = [TimeseriesMetric, ...TimeseriesMetric[]];

function unique(metrics: readonly TimeseriesMetric[]): Metrics {
  return [...new Set(metrics)] as Metrics;
}

/**
 * The metrics of the query by category and rollup: the metrics of the charts
 * and, on a detail page, of the cards.
 */
export function getCategorizedMetrics(
  variant: StatsVariant,
  hasEthPrice?: boolean
): Metrics {
  return unique([
    ...BLOB_CHART_METRICS,
    ...TotalDuplicatedBlobsChart.requiredMetrics,
    ...TotalBlobGasUsedChart.requiredMetrics,
    "totalBlobUsageSize",
    "totalBlobBaseFee",
    ...(hasEthPrice
      ? (["totalBlobBaseFeeUsd", "totalUsdPricedTransactions"] as const)
      : []),
    "totalTransactions",
    ...ActiveSendersChart.requiredMetrics,
    ...FEE_SELECTION_METRICS,
    ...(hasEthPrice ? FEE_SELECTION_USD_METRICS : []),
    ...SELECTION_BLOB_SPACE_METRICS,
    ...(variant === "detail" ? TIME_FRAME_CATEGORIZED_METRICS : []),
  ]);
}

/**
 * The metrics of the query for all the network: the metrics of the charts
 * and, on a detail page, of the cards.
 */
export function getGlobalMetrics(
  variant: StatsVariant,
  hasEthPrice?: boolean
): Metrics {
  return unique([
    "maxBlobGasPrice",
    "avgBlobGasPrice",
    "minBlobGasPrice",
    ...BlocksChart.requiredMetrics,
    ...AvgBlobsPerBlockChart.requiredMetrics,
    ...AvgBlobTxsPerBlockChart.requiredMetrics,
    // The address metrics. Only the active senders have values by category
    // and rollup, so the other address charts are for all the network.
    ...TotalUniqueAddressesChart.requiredMetrics,
    ...ActiveAddressesChart.requiredMetrics,
    ...AddressFlowChart.requiredMetrics,
    ...TotalAddressesChart.requiredMetrics,
    ...ActiveRollupsChart.requiredMetrics,
    "totalBlobAsCalldataGasUsed",
    "totalBlobGasUsed",
    ...(hasEthPrice
      ? (["maxEthPrice", "avgEthPrice", "minEthPrice"] as const)
      : []),
    "blobSpaceUtilization",
    ...BLOB_SPACE_CAPACITY_METRICS,
    "totalBlobs",
    ...BLOB_USAGE_TOTAL_METRICS,
    ...(variant === "detail" ? TIME_FRAME_GLOBAL_METRICS : []),
  ]);
}

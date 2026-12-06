import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import type { AggregatedMetrics } from "~/hooks/useAggregateOverallStats";

/** The datasets of one timeseries query, and its loading state. */
export type StatsQuery = {
  datasets?: TimeseriesDataset | TimeseriesDataset[];
  isLoading: boolean;
};

/** The props that the stats page gives to each of its sections. */
export type StatsSectionProps = {
  /** The overall metrics of the selected categories and rollups. */
  metrics?: AggregatedMetrics;
  /** The datasets of the metrics that the filters change. */
  categorized: StatsQuery;
  /** The datasets of the metrics for all the network. */
  global: StatsQuery;
  /** True when the network has an ETH price. Undefined while it loads. */
  hasEthPrice?: boolean;
  /** The size of a blob in bytes. Undefined while it loads. */
  blobSize?: number;
  /** The blob gas of one blob. Undefined while it loads. */
  gasPerBlob?: bigint;
  /** True when a category or rollup filter is set. */
  isFiltered: boolean;
};

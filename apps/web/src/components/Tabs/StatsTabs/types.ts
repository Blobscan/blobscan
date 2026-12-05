import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import type { AggregatedMetrics } from "~/hooks/useAggregateOverallStats";

export type StatsDatasets = TimeseriesDataset | TimeseriesDataset[];

/** The props that the stats page gives to each of its sections. */
export type StatsSectionProps = {
  /** The overall metrics of the selected categories and rollups. */
  metrics?: AggregatedMetrics;
  /** The datasets of the metrics that the filters change. */
  categorizedDatasets?: StatsDatasets;
  isCategorizedLoading: boolean;
  /** The datasets of the metrics for all the network. */
  globalDatasets?: StatsDatasets;
  isGlobalLoading: boolean;
  /** True when the network has an ETH price. Undefined while it loads. */
  isMainnet?: boolean;
  /** The size of a blob in bytes. Undefined while it loads. */
  blobSize?: number;
  /** True when a category or rollup filter is set. */
  isFiltered: boolean;
};

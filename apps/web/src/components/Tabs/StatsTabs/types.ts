import type { AggregatedMetrics } from "~/components/Tabs/StatsTabs/helpers/metrics";
import type { ChartMarker } from "~/components/TimeseriesCharts/fork-markers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

/** The datasets of one timeseries query, and its loading state. */
export type StatsQuery = {
  datasets?: TimeseriesDataset | TimeseriesDataset[];
  isLoading: boolean;
};

/**
 * Where a section shows. The overview shows the all-time cards of the network
 * and compact charts with a link to the detail page. The detail page shows
 * the cards of the selected time frame and filters, and full charts.
 */
export type StatsVariant = "overview" | "detail";

/** The props that the stats pages give to each of their sections. */
export type StatsSectionProps = {
  variant: StatsVariant;
  /**
   * The card metrics: all-time on the overview, and of the time frame and
   * the filters on the detail page.
   */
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
  /** True when a category or rollup filter is set. Only on a detail page. */
  isFiltered: boolean;
  /** The fork activations, to mark on the charts of the blob limits. */
  markers?: readonly ChartMarker[];
};

import type { Fork } from "@blobscan/chains";

import type { AggregatedMetrics } from "~/components/Tabs/StatsTabs/helpers/metrics";
import type { ChartMarker } from "~/components/TimeseriesCharts/fork-markers";
import type {
  DatasetId,
  TimeseriesDataset,
} from "~/components/TimeseriesCharts/helpers";
import type { StatPageName } from "~/routes";

/** The datasets of one timeseries query, and its loading state. */
export type StatsQuery = {
  datasets?: TimeseriesDataset | TimeseriesDataset[];
  isLoading: boolean;
};

/** The card metrics of one category or rollup. */
export type DimensionMetrics = {
  /** The id of the dataset of the category or rollup. */
  id: DatasetId;
  metrics: AggregatedMetrics;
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
  /**
   * The card metrics of each category and rollup: of each rollup and of the
   * "other" category on the overview, and of each selected row on the detail
   * page. Undefined while they load.
   */
  dimensionMetrics?: DimensionMetrics[];
  /** The datasets of the metrics that the filters change. */
  categorized: StatsQuery;
  /** The datasets of the metrics for all the network. */
  global: StatsQuery;
  /** True when the network has an ETH price. Undefined while it loads. */
  hasEthPrice?: boolean;
  /** The blob gas of one blob. Undefined while it loads. */
  gasPerBlob?: bigint;
  /** True when a category or rollup filter is set. Only on a detail page. */
  isFiltered: boolean;
  /**
   * The detail page that shows the section. A detail page shows only the
   * chart of the page and its cards. Not used on the overview.
   */
  page?: StatPageName;
  /**
   * The forks of the chain, from the oldest to the newest. They give the
   * blob limit of a block at a point in time. Undefined when the network has
   * no chain config.
   */
  forks?: readonly Fork[];
  /** The fork activations, to mark on the charts of the blob limits. */
  markers?: readonly ChartMarker[];
};

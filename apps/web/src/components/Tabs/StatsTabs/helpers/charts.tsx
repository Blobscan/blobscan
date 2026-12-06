import type { ReactNode } from "react";

import { NetworkWideBadge } from "~/components/Badges/NetworkWideBadge";
import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import { Link } from "~/components/Link";
import type { FeeUnit } from "~/components/Toggles";
import { routes } from "~/routes";
import type { StatPageName } from "~/routes";
import type { StatsQuery } from "../types";

/**
 * The props that all the charts of the stats page have. A compact chart has
 * no legend, no data zoom and no toolbox.
 */
const CHART_PROPS = {
  compact: true,
  skeletonOpts: { chart: { itemCount: 15 } },
} satisfies Partial<TimeseriesChartProps>;

type ChartControlsOpts = { isNetworkWide?: boolean; unit?: FeeUnit };

/**
 * The header controls of a chart: a link to the page of the chart, after a
 * network-wide mark when a filter does not change the chart.
 */
export function buildChartControls(
  page: StatPageName,
  { isNetworkWide, unit }: ChartControlsOpts = {}
): ReactNode {
  return (
    <div className="flex items-center gap-3">
      {isNetworkWide && <NetworkWideBadge />}
      <Link
        href={`${routes.statPage(page)}${
          unit && unit !== "eth" ? `?unit=${unit}` : ""
        }`}
      >
        <span className="text-sm">Full View</span>
      </Link>
    </div>
  );
}

/** The props of a stats chart: the compact style and the datasets of a query. */
export function buildChartDataProps({ datasets, isLoading }: StatsQuery) {
  return {
    ...CHART_PROPS,
    dataset: datasets,
    isLoading,
  } satisfies TimeseriesChartProps;
}

/** The props of a stats chart, with the header controls. */
export function buildChartProps(
  query: StatsQuery,
  page: StatPageName,
  opts?: ChartControlsOpts
) {
  return {
    ...buildChartDataProps(query),
    headerControls: buildChartControls(page, opts),
  } satisfies TimeseriesChartProps;
}

import type { ReactNode } from "react";

import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import { Link } from "~/components/Link";
import { routes } from "~/routes";
import type { StatPageName } from "~/routes";
import type { StatsQuery, StatsVariant } from "../types";

/**
 * The style of the charts of each variant. A compact chart has no legend, no
 * data zoom and no toolbox.
 */
const CHART_PROPS = {
  overview: { compact: true, skeletonOpts: { chart: { itemCount: 15 } } },
  // The "2xl" chart fills the free height of the viewport.
  detail: { size: "2xl" },
} satisfies Record<StatsVariant, Partial<TimeseriesChartProps>>;

/** The charts on each line: two on the overview, one on a detail page. */
export const CHART_COLUMNS = {
  overview: 2,
  detail: 1,
} as const satisfies Record<StatsVariant, 1 | 2>;

export type ChartControlsOpts = {
  /** The query of the detail page link, for example the selected metric. */
  query?: Record<string, string | undefined>;
};

function toQueryString(query: ChartControlsOpts["query"] = {}) {
  const params = new URLSearchParams(
    Object.entries(query).filter(
      (entry): entry is [string, string] => entry[1] !== undefined
    )
  ).toString();

  return params ? `?${params}` : "";
}

/**
 * The header controls of a chart: on the overview, a link to the detail
 * page.
 */
export function buildChartControls(
  variant: StatsVariant,
  page: StatPageName,
  { query }: ChartControlsOpts = {}
): ReactNode {
  if (variant !== "overview") {
    return undefined;
  }

  return (
    <Link href={`${routes.statPage(page)}${toQueryString(query)}`}>
      <span className="text-sm">Full View</span>
    </Link>
  );
}

/** The props of a stats chart: the style and the datasets of a query. */
export function buildChartDataProps(
  variant: StatsVariant,
  { datasets, isLoading }: StatsQuery
) {
  return {
    ...CHART_PROPS[variant],
    dataset: datasets,
    isLoading,
  } satisfies TimeseriesChartProps;
}

/** The props of a stats chart, with the header controls. */
export function buildChartProps(
  variant: StatsVariant,
  query: StatsQuery,
  page: StatPageName,
  opts?: ChartControlsOpts
) {
  return {
    ...buildChartDataProps(variant, query),
    headerControls: buildChartControls(variant, page, opts),
  } satisfies TimeseriesChartProps;
}

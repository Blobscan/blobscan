import type { ReactNode } from "react";

import {
  NETWORK_WIDE_DESCRIPTION,
  NetworkWideBadge,
} from "~/components/Badges/NetworkWideBadge";
import type { MetricCardProps } from "~/components/Cards/MetricCard";
import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import { Link } from "~/components/Link";
import type { FeeUnit } from "~/components/Toggles";
import { routes } from "~/routes";

/**
 * The props that all the charts of the stats page have. A compact chart has
 * no legend, no data zoom and no toolbox.
 */
export const CHART_PROPS = {
  compact: true,
  skeletonOpts: { chart: { itemCount: 15 } },
} satisfies Partial<TimeseriesChartProps>;

/**
 * The header controls of a chart: a link to the page of the chart, after a
 * network-wide mark when a filter does not change the chart.
 */
export function buildChartControls(
  statName: string,
  { isNetworkWide, unit }: { isNetworkWide?: boolean; unit?: FeeUnit } = {}
): ReactNode {
  return (
    <div className="flex items-center gap-3">
      {isNetworkWide && <NetworkWideBadge />}
      <Link
        href={`${routes.stat(statName)}${
          unit && unit !== "eth" ? `?unit=${unit}` : ""
        }`}
      >
        <span className="text-sm">Full View</span>
      </Link>
    </div>
  );
}

/**
 * Marks a card as network-wide when a filter is set: the filters do not
 * change its value.
 */
export function networkWideCard(
  card: MetricCardProps,
  isFiltered: boolean
): MetricCardProps {
  if (!isFiltered) {
    return card;
  }

  return {
    ...card,
    description: card.description ? (
      <>
        {card.description} {NETWORK_WIDE_DESCRIPTION}
      </>
    ) : (
      NETWORK_WIDE_DESCRIPTION
    ),
    badge: <NetworkWideBadge />,
  };
}

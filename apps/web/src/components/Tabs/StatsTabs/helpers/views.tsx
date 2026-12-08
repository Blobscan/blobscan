import type { FC, ReactNode } from "react";
import { Fragment } from "react";

import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import type {
  MetricsSectionCard,
  MetricsSectionLayoutProps,
} from "~/components/Layouts/MetricsSectionLayout";
import { STAT_PAGE_NAMES } from "~/routes";
import type { StatPageName } from "~/routes";
import type { StatsSectionProps, StatsVariant } from "../types";
import { markUnavailable } from "./cards";
import { CHART_COLUMNS } from "./charts";

/** One detail page of a section: its chart and the cards about it. */
export type StatsChartView = {
  page: StatPageName;
  cards: MetricsSectionCard[];
  chart: ReactNode;
};

/**
 * Selects the views that a section shows. The overview shows all the views
 * of the section, in the order of `STAT_PAGE_NAMES`. The chart menu of a
 * detail page uses the same order. A detail page shows only the view of its
 * page, or the first view when no view has that page.
 */
export function selectViews(
  variant: StatsVariant,
  views: StatsChartView[],
  page?: StatPageName
): StatsChartView[] {
  if (variant === "overview") {
    return [...views].sort(
      (a, b) =>
        STAT_PAGE_NAMES.indexOf(a.page) - STAT_PAGE_NAMES.indexOf(b.page)
    );
  }

  const view = views.find((v) => v.page === page) ?? views[0];

  return view ? [view] : [];
}

export type StatsViewsLayoutProps = {
  /** The section that shows the views. */
  section: Pick<StatsSectionProps, "variant" | "metrics" | "page">;
  views: StatsChartView[];
  /**
   * True while the values of the cards load. After that, a card with no
   * value shows N/A. By default, the cards load while the section has no
   * metrics.
   */
  isLoading?: boolean;
  /** The maximum number of cards with a bar on one line. */
  maxBarCardsPerLine?: MetricsSectionLayoutProps["maxBarCardsPerLine"];
};

/**
 * The cards and the charts of a section. The overview shows all of them. A
 * detail page shows only the charts and the cards of its view.
 */
export const StatsViewsLayout: FC<StatsViewsLayoutProps> = function ({
  section: { variant, metrics, page },
  views,
  isLoading = !metrics,
  maxBarCardsPerLine,
}) {
  const shown = selectViews(variant, views, page);
  const cards = shown.flatMap((view) => view.cards);

  return (
    <MetricsSectionLayout
      cards={markUnavailable(cards, isLoading)}
      maxBarCardsPerLine={maxBarCardsPerLine}
      chartColumns={CHART_COLUMNS[variant]}
    >
      {shown.map((view) => (
        <Fragment key={view.page}>{view.chart}</Fragment>
      ))}
    </MetricsSectionLayout>
  );
};

import type { FC, ReactNode } from "react";
import { Fragment } from "react";

import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import { STAT_PAGE_NAMES } from "~/routes";
import type { StatPageName } from "~/routes";
import type { StatsVariant } from "../types";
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
  variant: StatsVariant;
  views: StatsChartView[];
  /** The detail page that shows the views. Not used on the overview. */
  page?: StatPageName;
  /**
   * The names of the cards that the overview shows first, in this order.
   * Use it to put the cards with a bar in the first row: the overview shows
   * the cards of all the views, and a card without a bar in the row of a bar
   * card grows to its height.
   */
  overviewFirstCards?: string[];
};

function orderCards(
  cards: MetricsSectionCard[],
  firstNames: string[] = []
): MetricsSectionCard[] {
  const first = firstNames.flatMap((name) =>
    cards.filter((card) => card.name === name)
  );

  return [...first, ...cards.filter((card) => !first.includes(card))];
}

/**
 * The cards and the charts of a section. The overview shows all of them. A
 * detail page shows only the charts and the cards of its view.
 */
export const StatsViewsLayout: FC<StatsViewsLayoutProps> = function ({
  variant,
  views,
  page,
  overviewFirstCards,
}) {
  const shown = selectViews(variant, views, page);
  const cards = shown.flatMap((view) => view.cards);

  return (
    <MetricsSectionLayout
      cards={
        variant === "overview" ? orderCards(cards, overviewFirstCards) : cards
      }
      chartColumns={CHART_COLUMNS[variant]}
    >
      {shown.map((view) => (
        <Fragment key={view.page}>{view.chart}</Fragment>
      ))}
    </MetricsSectionLayout>
  );
};

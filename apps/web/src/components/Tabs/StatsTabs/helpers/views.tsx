import type { FC, ReactNode } from "react";
import { Fragment } from "react";

import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import type { StatPageName } from "~/routes";
import type { StatsVariant } from "../types";
import { CHART_COLUMNS } from "./charts";

/**
 * One detail page of a section: its chart and the cards about it. Usually a
 * view has one chart. The Fees view has two charts of the same total fees.
 */
export type StatsChartView = {
  page: StatPageName;
  cards: MetricsSectionCard[];
  chart: ReactNode;
};

/**
 * Selects the views that a section shows. The overview shows all the views
 * of the section. A detail page shows only the view of its page, or the
 * first view when no view has that page.
 */
export function selectViews(
  variant: StatsVariant,
  views: StatsChartView[],
  page?: StatPageName
): StatsChartView[] {
  if (variant === "overview") {
    return views;
  }

  const view = views.find((v) => v.page === page) ?? views[0];

  return view ? [view] : [];
}

export type StatsViewsLayoutProps = {
  variant: StatsVariant;
  views: StatsChartView[];
  /** The detail page that shows the views. Not used on the overview. */
  page?: StatPageName;
};

/**
 * The cards and the charts of a section. The overview shows all of them. A
 * detail page shows only the charts and the cards of its view.
 */
export const StatsViewsLayout: FC<StatsViewsLayoutProps> = function ({
  variant,
  views,
  page,
}) {
  const shown = selectViews(variant, views, page);

  return (
    <MetricsSectionLayout
      cards={shown.flatMap((view) => view.cards)}
      chartColumns={CHART_COLUMNS[variant]}
    >
      {shown.map((view) => (
        <Fragment key={view.page}>{view.chart}</Fragment>
      ))}
    </MetricsSectionLayout>
  );
};

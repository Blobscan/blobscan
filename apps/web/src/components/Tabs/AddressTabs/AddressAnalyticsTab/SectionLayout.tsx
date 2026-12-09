import type { FC, ReactNode } from "react";
import { useMemo } from "react";

import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import { CHART_COLUMNS } from "~/components/Tabs/StatsTabs/helpers/charts";
import { SectionChart } from "./SectionChart";
import type { ChartSpec } from "./helpers/charts";
import { buildDataset } from "./helpers/charts";
import type { AnalyticsSectionProps } from "./types";

export type SectionLayoutProps = Pick<
  AnalyticsSectionProps,
  | "chartTimeseries"
  | "isChartTimeseriesLoading"
  | "roles"
  | "mainRole"
  | "showUsd"
> & {
  cards: MetricsSectionCard[];
  charts: ChartSpec[];
  /** The controls of the charts, for example the time frame. */
  controls: ReactNode;
};

/**
 * The layout of a section of the Analytics tab: the metric cards, the
 * controls, then one card for each chart. Each chart has the full width, the
 * same as on the detail pages of the stats.
 */
export const SectionLayout: FC<SectionLayoutProps> = function ({
  cards,
  charts,
  controls,
  chartTimeseries,
  isChartTimeseriesLoading,
  roles,
  mainRole,
  showUsd,
}) {
  const dataset = useMemo(
    () => (chartTimeseries ? buildDataset(chartTimeseries) : undefined),
    [chartTimeseries]
  );

  return (
    <MetricsSectionLayout
      cards={cards}
      controls={controls}
      chartColumns={CHART_COLUMNS.detail}
    >
      {charts.map((chart) => (
        <SectionChart
          key={chart.title}
          chart={chart}
          data={chartTimeseries}
          dataset={dataset}
          roles={roles}
          mainRole={mainRole}
          showUsd={showUsd}
          isLoading={isChartTimeseriesLoading}
        />
      ))}
    </MetricsSectionLayout>
  );
};

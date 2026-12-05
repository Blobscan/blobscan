import type { FC, ReactNode } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { SectionCharts } from "./SectionCharts";
import type { ChartSpec } from "./helpers/charts";
import type { AnalyticsSectionProps } from "./types";

export type SectionLayoutProps = Pick<
  AnalyticsSectionProps,
  "timeseries" | "isTimeseriesLoading" | "roles" | "mainRole"
> & {
  cards: MetricCardProps[];
  charts: ChartSpec[];
  /** The controls of the charts, for example the time frame. */
  controls: ReactNode;
};

/**
 * The layout of a section of the Analytics tab: the metric cards, then one
 * card with the controls and the charts.
 */
export const SectionLayout: FC<SectionLayoutProps> = function ({
  cards,
  charts,
  controls,
  timeseries,
  isTimeseriesLoading,
  roles,
  mainRole,
}) {
  return (
    <MetricsSectionLayout cards={cards} controls={controls}>
      <SectionCharts
        charts={charts}
        data={timeseries}
        roles={roles}
        mainRole={mainRole}
        isLoading={isTimeseriesLoading}
      />
    </MetricsSectionLayout>
  );
};

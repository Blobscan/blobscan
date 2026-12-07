import type { FC, ReactNode } from "react";
import { useMemo } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { SectionChart } from "./SectionChart";
import type { ChartSpec } from "./helpers/charts";
import { buildDataset } from "./helpers/charts";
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
 * The layout of a section of the Analytics tab: the metric cards, the
 * controls, then one card for each chart.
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
  const dataset = useMemo(
    () => (timeseries ? buildDataset(timeseries) : undefined),
    [timeseries]
  );

  return (
    <MetricsSectionLayout
      cards={cards}
      // Its cards use the columns of the grid: one card has the full width.
      cardLayout="grid"
      controls={controls}
    >
      {charts.map((chart) => (
        <SectionChart
          key={chart.title}
          chart={chart}
          data={timeseries}
          dataset={dataset}
          roles={roles}
          mainRole={mainRole}
          isLoading={isTimeseriesLoading}
        />
      ))}
    </MetricsSectionLayout>
  );
};

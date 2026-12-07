import type { FC, ReactNode } from "react";

import { Card } from "~/components/Cards/Card";
import { MetricCard } from "~/components/Cards/MetricCard";
import type { MetricCardProps } from "~/components/Cards/MetricCard";

export type MetricsSectionLayoutProps = {
  cards: MetricCardProps[];
  /** The controls of the charts, for example the time frame. */
  controls?: ReactNode;
  /** The charts on each line on large screens. The default is 2. */
  chartColumns?: 1 | 2;
  /**
   * The charts, two on each line. Each chart must have its own card, as the
   * timeseries charts do.
   */
  children: ReactNode;
};

/**
 * The layout of a section of metrics: the metric cards, the controls of the
 * charts, then the charts, two on each line on large screens. The address
 * and the stats pages use it.
 */
export const MetricsSectionLayout: FC<MetricsSectionLayoutProps> = function ({
  cards,
  controls,
  chartColumns = 2,
  children,
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {cards.map((card) => (
          <MetricCard key={card.name} {...card} />
        ))}
      </div>
      {controls && (
        <Card compact>
          <div className="flex flex-wrap items-center gap-4">{controls}</div>
        </Card>
      )}
      <div
        className={
          chartColumns === 2
            ? "grid grid-cols-1 gap-6 lg:grid-cols-2"
            : "grid grid-cols-1 gap-6"
        }
      >
        {children}
      </div>
    </div>
  );
};

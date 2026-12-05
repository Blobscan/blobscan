import type { FC, ReactNode } from "react";

import { Card } from "~/components/Cards/Card";
import { MetricCard } from "~/components/Cards/MetricCard";
import type { MetricCardProps } from "~/components/Cards/MetricCard";

export type MetricsSectionLayoutProps = {
  cards: MetricCardProps[];
  /** The controls of the charts, for example the time frame. */
  controls?: ReactNode;
  /** The charts. They show one chart on each line. */
  children: ReactNode;
};

/**
 * The layout of a section of metrics: the metric cards, then one card with
 * the controls and the charts. The address and the stats pages use it.
 */
export const MetricsSectionLayout: FC<MetricsSectionLayoutProps> = function ({
  cards,
  controls,
  children,
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {cards.map((card) => (
          <MetricCard key={card.name} {...card} />
        ))}
      </div>
      <Card>
        {/* The Card gap is too small between the controls and the charts. */}
        <div className="flex flex-col gap-10">
          {controls && (
            <div className="flex flex-wrap items-center gap-4">{controls}</div>
          )}
          <div className="flex flex-col gap-14">{children}</div>
        </div>
      </Card>
    </div>
  );
};

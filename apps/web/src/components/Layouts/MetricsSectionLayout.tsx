import { Children } from "react";
import type { FC, ReactNode } from "react";

import { Card } from "~/components/Cards/Card";
import { MetricCard } from "~/components/Cards/MetricCard";
import type { MetricCardProps } from "~/components/Cards/MetricCard";

export type MetricsSectionLayoutProps = {
  cards: MetricCardProps[];
  /** The controls of the charts, for example the time frame. */
  controls?: ReactNode;
  /** The charts. Each chart has its own card, two cards on each line. */
  children: ReactNode;
};

/**
 * The layout of a section of metrics: the metric cards, the controls of the
 * charts, then one card for each chart, two cards on each line on large
 * screens. The address and the stats pages use it.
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
      {controls && (
        <Card compact>
          <div className="flex flex-wrap items-center gap-4">{controls}</div>
        </Card>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Children.toArray(children).map((chart, i) => (
          <Card key={i}>{chart}</Card>
        ))}
      </div>
    </div>
  );
};

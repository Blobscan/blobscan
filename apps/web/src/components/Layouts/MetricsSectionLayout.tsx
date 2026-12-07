import type { FC, ReactNode } from "react";

import { Card } from "~/components/Cards/Card";
import { MetricCard } from "~/components/Cards/MetricCard";
import type { MetricCardProps } from "~/components/Cards/MetricCard";

/** A card of the section. */
export type MetricsSectionCard = MetricCardProps & {
  /**
   * In the "fit" layout, gives the card a larger minimum width and a larger
   * part of the free width of its row. Use it for a card with much content,
   * for example a range bar.
   */
  wide?: boolean;
};

/**
 * How the cards are placed. "fit" (the default) gives each card at least the
 * width of its full value, and the cards of a row share the rest of the
 * width. "grid" places the cards in columns of the same width, with compact
 * values; a card can use `className` to span columns.
 */
export type MetricsSectionCardLayout = "fit" | "grid";

// The empty items after the cards. In the last row, they take the free space
// of the missing cards, so that the cards of that row are not much wider
// than the cards of the other rows. Their height is 0.
const FILLER_COUNT = 4;

export type MetricsSectionLayoutProps = {
  cards: MetricsSectionCard[];
  cardLayout?: MetricsSectionCardLayout;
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
  cardLayout = "fit",
  controls,
  chartColumns = 2,
  children,
}) {
  return (
    <div className="flex flex-col gap-8">
      {cardLayout === "grid" ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {cards.map(({ wide: _wide, ...card }) => (
            <MetricCard key={card.name} {...card} />
          ))}
        </div>
      ) : (
        // The rows have a bottom margin, not a row gap, so that the row of
        // the fillers adds no height.
        <div className="-mb-6 flex flex-wrap gap-x-6">
          {cards.map(({ wide, ...card }) => (
            <div
              key={card.name}
              className={`mb-6 flex min-w-fit ${
                wide ? "grow-[2] basis-96" : "grow basis-60"
              }`}
            >
              <MetricCard {...card} isValueFull />
            </div>
          ))}
          {Array.from({ length: FILLER_COUNT }, (_, i) => (
            <div key={i} aria-hidden="true" className="h-0 grow basis-60" />
          ))}
        </div>
      )}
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

import { Fragment } from "react";
import type { FC, ReactNode } from "react";
import cn from "classnames";

import { Card } from "~/components/Cards/Card";
import { MetricCard } from "~/components/Cards/MetricCard";
import type { MetricCardProps } from "~/components/Cards/MetricCard";

/** A card of the section. */
export type MetricsSectionCard = MetricCardProps & {
  /**
   * True for a card with a bar under its value. The "fit" layout puts these
   * cards first. By default, a card with a footer is a card with a bar. Set
   * it to keep a card with the bar cards when its bar has no data.
   */
  hasBar?: boolean;
};

/**
 * How the cards are placed. "fit" (the default) puts the cards with a bar
 * first, then the other cards, with a maximum of four cards on each line.
 * "grid" places the cards in columns of the same width, with compact
 * values; a card can use `className` to span columns.
 */
export type MetricsSectionCardLayout = "fit" | "grid";

/** The maximum number of cards on one line. */
export const MAX_ROW_CARDS = 4;

/** The maximum number of card spaces of a card with a bar. */
const BAR_CARD_SPACES = 2;

// The widths of the "fit" layout. One card space is a column of the line:
// one column on small screens, then two, three and four columns. The gap
// between two columns is 1.5rem (gap-x-6).

// A card without a bar has one card space. A long value can make it wider,
// to a maximum of two card spaces.
const VALUE_CARD_CLASS = cn(
  "min-w-fit max-w-full basis-full",
  "sm:basis-[calc((100%-1.5rem)/2)]",
  "lg:max-w-[calc((100%-3rem)/3*2+1.5rem)] lg:basis-[calc((100%-3rem)/3)]",
  "xl:max-w-[calc((100%-1.5rem)/2)] xl:basis-[calc((100%-4.5rem)/4)]"
);

// The cards with a bar of a line share its width. Each card has a maximum of
// two card spaces. The key is the number of cards on the line.
const BAR_CARD_CLASSES: Record<number, string> = {
  1: "min-w-0 basis-full lg:basis-[calc((100%-1.5rem)/2)]",
  2: "min-w-0 basis-full lg:basis-[calc((100%-1.5rem)/2)]",
  3: "min-w-0 basis-full sm:basis-[calc((100%-1.5rem)/2)] lg:basis-[calc((100%-3rem)/3)]",
  4: "min-w-0 basis-full sm:basis-[calc((100%-1.5rem)/2)] xl:basis-[calc((100%-4.5rem)/4)]",
};

function isBarCard({ hasBar, footer }: MetricsSectionCard) {
  return hasBar ?? (footer !== undefined && footer !== null);
}

// On large screens a line has three card spaces, and a card with a bar has
// half of the line. Thus the cards of one line go on one line there only
// when they use no more than these sixths of the line.
const LG_LINE_SIXTHS = 6;
const LG_BAR_CARD_SIXTHS = 3;
const LG_VALUE_CARD_SIXTHS = 2;

function SectionMetricCard({ hasBar: _, ...card }: MetricsSectionCard) {
  return <MetricCard {...card} />;
}

/**
 * Ends a line of cards of the "fit" layout. It adds no height. With
 * `isBelowXlOnly`, it ends the line only on screens smaller than `xl`.
 */
function LineBreak({ isBelowXlOnly = false }: { isBelowXlOnly?: boolean }) {
  return isBelowXlOnly ? (
    <div
      aria-hidden="true"
      data-row-break-below-xl
      className="h-0 basis-full xl:hidden"
    />
  ) : (
    <div aria-hidden="true" data-row-break className="h-0 basis-full" />
  );
}

export type MetricsSectionLayoutProps = {
  cards: MetricsSectionCard[];
  cardLayout?: MetricsSectionCardLayout;
  /**
   * The maximum number of cards with a bar on one line, in the "fit" layout.
   * The default is the maximum number of cards on a line. Use a smaller
   * number to give more width to the bars.
   */
  maxBarCardsPerLine?: 1 | 2 | 3 | 4;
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
  maxBarCardsPerLine = MAX_ROW_CARDS,
  controls,
  chartColumns = 2,
  children,
}) {
  // The bar cards are first: they have the same height. When all the cards
  // go on one line, the other cards are on that line. If not, they start a
  // new line, because a card without a bar on the line of a bar card grows
  // to its height.
  const barCards = cards.filter(isBarCard);
  const valueCards = cards.filter((card) => !isBarCard(card));
  const barLineSize = maxBarCardsPerLine;
  const isOneLine =
    barCards.length <= barLineSize &&
    barCards.length * BAR_CARD_SPACES + valueCards.length <= MAX_ROW_CARDS;
  // The cards of one line can be too wide for a line of a large screen.
  // Then the other cards start a new line there.
  const isOneLineOnLg =
    barCards.length * LG_BAR_CARD_SIXTHS +
      valueCards.length * LG_VALUE_CARD_SIXTHS <=
    LG_LINE_SIXTHS;

  return (
    <div className="flex flex-col gap-8">
      {cardLayout === "grid" ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cards.map((card) => (
            <SectionMetricCard key={card.name} {...card} />
          ))}
        </div>
      ) : (
        // The lines have a bottom margin, not a row gap, so that the line
        // break adds no height.
        <div className="-mb-6 flex flex-wrap gap-x-6">
          {barCards.map((card, i) => {
            const lineStart = i - (i % barLineSize);
            const lineSize = Math.min(barLineSize, barCards.length - lineStart);
            const isLineEnd = i === lineStart + lineSize - 1;
            const isLastBarCard = i === barCards.length - 1;

            return (
              <Fragment key={card.name}>
                <div
                  data-bar-card
                  data-line-size={lineSize}
                  className={cn("mb-6 flex", BAR_CARD_CLASSES[lineSize])}
                >
                  <SectionMetricCard {...card} />
                </div>
                {/* The width of a card does not always end its line: a
                    card of a line of one has half of the line. */}
                {isLineEnd && !isLastBarCard && <LineBreak />}
              </Fragment>
            );
          })}
          {barCards.length > 0 &&
            valueCards.length > 0 &&
            (!isOneLine || !isOneLineOnLg) && (
              <LineBreak isBelowXlOnly={isOneLine} />
            )}
          {valueCards.map((card) => (
            <div key={card.name} className={cn("mb-6 flex", VALUE_CARD_CLASS)}>
              <SectionMetricCard {...card} />
            </div>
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

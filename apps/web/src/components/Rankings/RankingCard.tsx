import type { FC, ReactNode } from "react";
import cn from "classnames";

import { Card } from "~/components/Cards/Card";
import { EmptyState } from "~/components/EmptyState";
import { HelpIcon } from "~/components/HelpIcon";
import { Skeleton } from "~/components/Skeleton";
import { Table } from "~/components/Table";
import type {
  TableHeader as TableHeaderRow,
  TableRow,
} from "~/components/Table";
import type { RankedEntityType, RankingMetric } from "~/schemas/rankings";
import { FeePartsBar } from "./FeePartsBar";
import { RankMovement } from "./RankMovement";
import { RankedEntity } from "./RankedEntity";
import { ShareBar } from "./ShareBar";
import { Sparkline } from "./Sparkline";
import {
  formatSharePercentage,
  NO_VALUE,
  RANKED_ENTITY_COLUMN_LABELS,
  RANKING_EMPTY_TEXT,
  RANKING_METRICS,
} from "./helpers";
import type { RankingItem } from "./helpers";

export const RANKING_ERROR_TEXT =
  "The ranking is not available. Try again later.";

const SKELETON_ROW_COUNT = 10;

/**
 * The message that shows when the request of a ranking failed. `className`
 * gives the height of the message.
 */
export const RankingErrorMessage: FC<{ className?: string }> = function ({
  className,
}) {
  return (
    <p
      className={cn(
        "flex items-center justify-center text-center text-sm text-contentTertiary-light dark:text-contentTertiary-dark",
        className
      )}
    >
      {RANKING_ERROR_TEXT}
    </p>
  );
};

export type RankingCardProps = {
  title: string;
  /** A text that tells what the ranking shows. An icon after the title shows it. */
  description?: ReactNode;
  /** The metric that orders the ranking. */
  metric: RankingMetric;
  /** The type of the rows. It gives the header of the entity column. */
  entity: RankedEntityType;
  /** The rows of the ranking. Undefined shows that the rows load. */
  items?: RankingItem[];
  isLoading?: boolean;
  /** True when the request of the rows failed. */
  isError?: boolean;
  /** True when the network has an ETH price. Then a fee shows its USD value. */
  hasEthPrice?: boolean;
  /**
   * True when the network total of the metric is not available. Each share
   * is then a part of the total of the entities that have a value.
   */
  isSharePartial?: boolean;
};

// The minimum width of the table. It keeps space for the entity column,
// which gets the width that the other columns do not use. Without it, the
// entity column can get no width, and its header then has one letter on
// each line. When the card is narrower, the table scrolls horizontally, as
// the other tables of the app. The width is smaller where the trend column
// does not show.
const TABLE_CLASS_NAME =
  "min-w-[30rem] sm:min-w-[34rem] lg:min-w-[25rem] xl:min-w-[34rem]";

// The widths of the columns. The table has fixed columns, so each column
// has the same width in all the ranking cards and the bars of the cards are
// in line. The entity column has no width: it gets the space that remains.
// The value column has the width that a fee needs: a fee is the longest
// value, and it has the bar of the fee parts below it.
const RANK_COLUMN_CLASS_NAME = "w-8";
// The trend column has more padding on its right side, so that the sparkline
// is clearly apart from the value. The column does not show on a narrow
// screen. It also does not show between `lg` and `xl`: there the page has
// two columns of cards, and a card is too narrow for the trend.
const TREND_COLUMN_CLASS_NAME =
  "hidden w-36 pr-6 sm:table-cell lg:hidden xl:table-cell";
const SPARKLINE_WIDTH = 112;

/** The position of the trend column in a row. */
const TREND_COLUMN_INDEX = 2;
const VALUE_COLUMN_CLASS_NAME = "w-32";
const SHARE_COLUMN_CLASS_NAME = "w-20";
const MOVEMENT_COLUMN_CLASS_NAME = "w-[4.5rem]";

// The content of a cell that can have a bar. All the cells have the height
// of two lines of text and a bar, so all the rows have the same height.
const BAR_CELL_CLASS_NAME = "flex h-12 flex-col items-end";

/** Returns the header row of the table of a ranking. */
function getRankingHeader(
  metric: RankingMetric,
  entity: RankedEntityType
): TableHeaderRow {
  return {
    cells: [
      { item: "#", className: cn(RANK_COLUMN_CLASS_NAME, "text-right") },
      { item: RANKED_ENTITY_COLUMN_LABELS[entity] },
      { item: "Trend", className: TREND_COLUMN_CLASS_NAME },
      {
        item: RANKING_METRICS[metric].valueColumnLabel,
        className: cn(VALUE_COLUMN_CLASS_NAME, "text-right"),
      },
      { item: "Share", className: cn(SHARE_COLUMN_CLASS_NAME, "text-right") },
      {
        item: "Change",
        className: cn(MOVEMENT_COLUMN_CLASS_NAME, "text-right"),
      },
    ],
  };
}

const SECONDARY_CLASS_NAME =
  "text-xs text-contentTertiary-light dark:text-contentTertiary-dark";

/**
 * Returns one row of the table of a ranking: the rank, the ranked entity, a
 * sparkline of the value in each period of the rolling window, the value,
 * the share of the network total and the rank movement. Each bar is below
 * the value that it refers to: the bar of the share is below the share, and
 * the bar of the fee parts is below the total fee.
 */
function getRankedRow({
  item,
  metric,
  hasEthPrice = false,
  isSharePartial = false,
}: {
  item: RankingItem;
  metric: RankingMetric;
  hasEthPrice?: boolean;
  isSharePartial?: boolean;
}): TableRow {
  const { label, shareLabel, hasFeePartsBar, formatValue } =
    RANKING_METRICS[metric];
  const { primary, secondary } = formatValue(item.metrics, hasEthPrice);
  // In the fee ranking, the bars are at the bottom of their cells, so that
  // the two bars of a row are on one line. A value with no bar is in the
  // middle of the row.
  const barCellClassName = cn(
    BAR_CELL_CLASS_NAME,
    hasFeePartsBar ? "justify-between" : "justify-center"
  );

  return {
    cells: [
      {
        item: (
          <span
            data-testid="ranked-row-rank"
            title={item.rank === null ? "No rank" : `Rank ${item.rank}`}
            className="tabular-nums text-contentTertiary-light dark:text-contentTertiary-dark"
          >
            {item.rank ?? NO_VALUE}
          </span>
        ),
        className: "text-right",
      },
      { item: <RankedEntity entity={item.entity} /> },
      {
        item: (
          <Sparkline
            values={item.series}
            label={`${label} in each period of the window`}
            width={SPARKLINE_WIDTH}
          />
        ),
        className: TREND_COLUMN_CLASS_NAME,
      },
      {
        item: (
          <div className={cn(barCellClassName, "text-right tabular-nums")}>
            <span
              data-testid="ranked-row-value"
              className="font-medium text-content-light dark:text-content-dark"
            >
              {primary}
            </span>
            {secondary && (
              <span
                data-testid="ranked-row-secondary"
                className={SECONDARY_CLASS_NAME}
              >
                {secondary}
              </span>
            )}
            {hasFeePartsBar && (
              <div className="mt-1 w-full">
                <FeePartsBar metrics={item.metrics} />
              </div>
            )}
          </div>
        ),
      },
      {
        item: (
          <div className={barCellClassName}>
            <span data-testid="ranked-row-share" className="tabular-nums">
              {formatSharePercentage(item.share)}
            </span>
            <div className="mt-1 w-full">
              <ShareBar
                share={item.share}
                label={shareLabel}
                isPartial={isSharePartial}
              />
            </div>
          </div>
        ),
      },
      {
        item: (
          <span className="flex justify-end text-xs">
            <RankMovement
              rank={item.rank}
              previousRank={item.previousRank}
              isNew={item.isNew}
            />
          </span>
        ),
      },
    ],
  };
}

/** Returns the rows that show while the ranking loads. */
function getSkeletonRows(columnCount: number): TableRow[] {
  return Array.from({ length: SKELETON_ROW_COUNT }, () => ({
    cells: Array.from({ length: columnCount }, (_, i) => ({
      // The height is the height of a cell with data.
      item: (
        <div
          data-testid="ranking-row-skeleton"
          className="flex h-12 items-center"
          aria-hidden="true"
        >
          {/* The container of the skeleton is a flex item. Without a
              width, it has the width of its content, which is zero. */}
          <Skeleton containerClassName="w-full" height={16} />
        </div>
      ),
      // The trend column does not show on a narrow screen.
      className: i === TREND_COLUMN_INDEX ? TREND_COLUMN_CLASS_NAME : "",
    })),
  }));
}

/** A card with the first rows of a ranking. */
export const RankingCard: FC<RankingCardProps> = function ({
  title,
  description,
  metric,
  entity,
  items,
  isLoading = false,
  isError = false,
  hasEthPrice,
  isSharePartial,
}) {
  const isRowsLoading = isLoading || items === undefined;
  const isEmpty = !isRowsLoading && items.length === 0;
  const header = getRankingHeader(metric, entity);

  return (
    <Card
      dense
      className="h-full"
      header={
        <h3 className="flex min-w-0 items-center gap-1.5 text-base">
          <span className="truncate">{title}</span>
          {description && <HelpIcon description={description} />}
        </h3>
      }
    >
      {isError ? (
        <RankingErrorMessage className="h-40" />
      ) : isEmpty ? (
        <div className="h-56">
          <EmptyState size="sm" description={RANKING_EMPTY_TEXT} />
        </div>
      ) : (
        <div
          role={isRowsLoading ? "status" : undefined}
          aria-label={isRowsLoading ? `Loading ${title}` : undefined}
        >
          <Table
            className={TABLE_CLASS_NAME}
            size="xs"
            headers={[header]}
            rows={
              isRowsLoading
                ? getSkeletonRows(header.cells.length)
                : items.map((item) =>
                    getRankedRow({ item, metric, hasEthPrice, isSharePartial })
                  )
            }
            fixedColumnsWidth
            revealRows={!isRowsLoading}
          />
        </div>
      )}
    </Card>
  );
};

import type { FC, ReactNode } from "react";

import { Card } from "~/components/Cards/Card";
import { EmptyState } from "~/components/EmptyState";
import { HelpIcon } from "~/components/HelpIcon";
import { Skeleton } from "~/components/Skeleton";
import { Table } from "~/components/Table";
import type { TableRow } from "~/components/Table";
import type { RankedEntityType, RankingMetric } from "~/schemas/rankings";
import type { RankingItem } from "./helpers";
import {
  getRankedRow,
  getRankingHeader,
  TREND_COLUMN_CLASS_NAME,
  TREND_COLUMN_INDEX,
} from "./rows";

export const RANKING_CARD_EMPTY_TEXT = "No activity in this window";

export const RANKING_CARD_ERROR_TEXT =
  "The ranking is not available. Try again later.";

const SKELETON_ROW_COUNT = 10;

const MESSAGE_CLASS_NAME =
  "flex h-40 items-center justify-center text-center text-sm text-contentTertiary-light dark:text-contentTertiary-dark";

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
          <Skeleton width="100%" height={16} />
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
        <p className={MESSAGE_CLASS_NAME}>{RANKING_CARD_ERROR_TEXT}</p>
      ) : isEmpty ? (
        <div className="h-56">
          <EmptyState size="sm" description={RANKING_CARD_EMPTY_TEXT} />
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

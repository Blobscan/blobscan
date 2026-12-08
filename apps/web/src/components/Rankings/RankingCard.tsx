import type { FC, ReactNode } from "react";
import cn from "classnames";

import { Card } from "~/components/Cards/Card";
import { EmptyState } from "~/components/EmptyState";
import { HelpIcon } from "~/components/HelpIcon";
import { Skeleton } from "~/components/Skeleton";
import type { RankedEntityType, RankingMetric } from "~/schemas/rankings";
import {
  RANKED_ROW_SHARE_COLUMN_CLASS_NAME,
  getValueColumnClassName,
  RankedRow,
} from "./RankedRow";
import {
  RANKED_ENTITY_COLUMN_LABELS,
  RANKING_VALUE_COLUMN_LABELS,
} from "./helpers";
import type { RankingItem } from "./helpers";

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

/**
 * The headers of the columns of a ranking. Each header has the width of its
 * column in RankedRow. A screen reader does not need them: each cell of a
 * row has its own label.
 */
function ColumnHeaders({
  metric,
  entity,
}: {
  metric: RankingMetric;
  entity: RankedEntityType;
}) {
  return (
    <div
      aria-hidden="true"
      data-testid="ranking-column-headers"
      className="flex items-center gap-2 border-b border-border-light/50 pb-2 text-xs font-medium text-contentTertiary-light dark:border-border-dark/50 dark:text-contentTertiary-dark sm:gap-3"
    >
      <span className="w-6 shrink-0 text-right">#</span>
      <span className="min-w-0 flex-1 truncate">
        {RANKED_ENTITY_COLUMN_LABELS[entity]}
      </span>
      <span className="hidden w-[72px] shrink-0 sm:block">Trend</span>
      <span
        className={cn(
          "shrink-0 truncate text-right",
          getValueColumnClassName(metric)
        )}
      >
        {RANKING_VALUE_COLUMN_LABELS[metric]}
      </span>
      <span
        className={cn(
          "shrink-0 text-right",
          RANKED_ROW_SHARE_COLUMN_CLASS_NAME
        )}
      >
        Share
      </span>
      <span className="w-12 shrink-0 whitespace-nowrap text-right">Change</span>
    </div>
  );
}

function RowSkeleton() {
  return (
    <li className="flex flex-col gap-1.5 py-2.5" aria-hidden="true">
      <div className="flex items-center gap-3">
        <Skeleton width={16} height={16} />
        <div className="flex-1">
          <Skeleton width="45%" height={16} />
        </div>
        <Skeleton width={56} height={16} />
        <Skeleton width={48} height={16} />
        <Skeleton width={36} height={16} />
      </div>
    </li>
  );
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
      ) : isRowsLoading ? (
        <div role="status" aria-label={`Loading ${title}`}>
          <ColumnHeaders metric={metric} entity={entity} />
          <ol>
            {Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => (
              <RowSkeleton key={i} />
            ))}
          </ol>
        </div>
      ) : isEmpty ? (
        <div className="h-56">
          <EmptyState size="sm" description={RANKING_CARD_EMPTY_TEXT} />
        </div>
      ) : (
        <>
          <ColumnHeaders metric={metric} entity={entity} />
          <ol className="divide-y divide-border-light/50 dark:divide-border-dark/50">
            {items.map((item, i) => (
              <RankedRow
                key={item.address ?? item.rollup}
                item={item}
                metric={metric}
                hasEthPrice={hasEthPrice}
                isSharePartial={isSharePartial}
                revealIndex={i}
              />
            ))}
          </ol>
        </>
      )}
    </Card>
  );
};

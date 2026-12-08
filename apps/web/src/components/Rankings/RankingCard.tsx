import type { FC, ReactNode } from "react";

import { Card } from "~/components/Cards/Card";
import { EmptyState } from "~/components/EmptyState";
import { HelpIcon } from "~/components/HelpIcon";
import { Skeleton } from "~/components/Skeleton";
import type { RankingMetric } from "~/schemas/rankings";
import { RankedRow } from "./RankedRow";
import { getMetricValue } from "./helpers";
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
  /** The rows of the ranking. Undefined shows that the rows load. */
  items?: RankingItem[];
  isLoading?: boolean;
  /** True when the request of the rows failed. */
  isError?: boolean;
  /** True when the network has an ETH price. Then a fee shows its USD value. */
  hasEthPrice?: boolean;
};

function RowSkeleton() {
  return (
    <li className="flex flex-col gap-1.5 py-2.5" aria-hidden="true">
      <div className="flex items-center gap-3">
        <Skeleton width={16} height={16} />
        <div className="flex-1">
          <Skeleton width="45%" height={16} />
        </div>
        <Skeleton width={56} height={16} />
        <Skeleton width={36} height={16} />
      </div>
      <div className="pl-9">
        <Skeleton height={4} borderRadius={6} />
      </div>
    </li>
  );
}

/** A card with the first rows of a ranking. */
export const RankingCard: FC<RankingCardProps> = function ({
  title,
  description,
  metric,
  items,
  isLoading = false,
  isError = false,
  hasEthPrice,
}) {
  const isRowsLoading = isLoading || items === undefined;
  const isEmpty = !isRowsLoading && items.length === 0;
  // The rows are in the order of the ranking, so the first row has the
  // largest value.
  const firstItem = items?.[0];
  const maxValue = firstItem ? getMetricValue(firstItem.metrics, metric) : null;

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
        <ol className="divide-y divide-border-light/50 dark:divide-border-dark/50">
          {items.map((item, i) => (
            <RankedRow
              key={item.address ?? item.rollup}
              item={item}
              metric={metric}
              maxValue={maxValue}
              hasEthPrice={hasEthPrice}
              revealIndex={i}
            />
          ))}
        </ol>
      )}
    </Card>
  );
};

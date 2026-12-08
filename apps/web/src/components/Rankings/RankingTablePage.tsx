import type { FC } from "react";
import NextLink from "next/link";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronRightIcon,
} from "@heroicons/react/20/solid";
import cn from "classnames";
import Skeleton from "react-loading-skeleton";

import "react-loading-skeleton/dist/skeleton.css";
import { Card } from "~/components/Cards/Card";
import { EmptyState } from "~/components/EmptyState";
import { HelpIcon } from "~/components/HelpIcon";
import { RankingTimeFrameSelector } from "~/components/Selectors/RankingTimeFrameSelector";
import { Listbox } from "~/components/Selects";
import { SeoMetaTags } from "~/components/SeoMetaTags";
import { Table } from "~/components/Table";
import type { TableProps } from "~/components/Table";
import { api } from "~/api-client";
import { useIsMainnet } from "~/hooks/useIsMainnet";
import { useUrlState } from "~/hooks/useUrlState";
import ErrorPage from "~/pages/_error";
import { routes } from "~/routes";
import {
  DEFAULT_RANKING_METRIC,
  DEFAULT_RANKING_PAGE_SIZE,
  DEFAULT_RANKING_TIME_FRAME,
  RANKING_PAGE_SIZES,
  rankingTableParamsSchema,
} from "~/schemas/rankings";
import type { RankingMetric } from "~/schemas/rankings";
import type { Sort } from "~/schemas/sort";
import { formatEthFiatPrice, formatNumber } from "~/utils";
import { PageNumberPagination } from "./PageNumberPagination";
import { RankMovement } from "./RankMovement";
import { RankedEntity } from "./RankedEntity";
import {
  formatEfficiency,
  formatFee,
  formatMetricValue,
  formatSharePercentage,
  getDisplayedFee,
  NO_VALUE,
  RANKED_ENTITY_LABELS,
  RANKING_METRIC_LABELS,
  RANKING_QUERY_OPTIONS,
} from "./helpers";
import type { RankedEntityType, RankingItem } from "./helpers";

export type RankingTablePageProps = {
  /** The type of the ranked entities of the table. */
  entity: RankedEntityType;
};

const PAGE_SIZE_OPTIONS = RANKING_PAGE_SIZES.map((value) => ({ value }));

const NUMBER_CELL_CLASS_NAME = "text-right tabular-nums";

const SHARE_DESCRIPTION =
  "The part of the network total that the entity has, for the metric that orders the table.";

function isRankingPageSize(value: number | undefined): value is number {
  return RANKING_PAGE_SIZES.some((size) => size === value);
}

function SortableHeader({
  metric,
  activeMetric,
  sort,
  onSort,
}: {
  metric: RankingMetric;
  activeMetric: RankingMetric;
  sort: Sort;
  onSort: (metric: RankingMetric) => void;
}) {
  const isActive = metric === activeMetric;
  const label = RANKING_METRIC_LABELS[metric];
  const SortIcon = sort === "asc" ? ArrowUpIcon : ArrowDownIcon;

  return (
    <button
      type="button"
      onClick={() => onSort(metric)}
      title={
        isActive
          ? `Change the order of ${label.toLowerCase()}`
          : `Order by ${label.toLowerCase()}`
      }
      className={cn(
        "inline-flex items-center gap-1 rounded font-semibold hover:text-accent-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 dark:hover:text-accent-dark",
        { "text-accent-light dark:text-accent-dark": isActive }
      )}
    >
      {label}
      <SortIcon
        aria-hidden="true"
        className={cn("h-3.5 w-3.5", { "opacity-0": !isActive })}
      />
    </button>
  );
}

function FeeCell({
  item,
  hasEthPrice,
}: {
  item: RankingItem;
  hasEthPrice: boolean;
}) {
  const { wei, usd, isTotalFeeAvailable } = getDisplayedFee(item.metrics);

  return (
    <div className="flex flex-col items-end">
      <span>{formatFee(wei)}</span>
      {hasEthPrice && usd !== null && (
        <span className="text-xs text-contentTertiary-light dark:text-contentTertiary-dark">
          {formatEthFiatPrice(usd)}
        </span>
      )}
      {!isTotalFeeAvailable && (
        <span className="text-xs text-contentTertiary-light dark:text-contentTertiary-dark">
          Total fee not available
        </span>
      )}
    </div>
  );
}

/**
 * The page with the full ranking of one type of ranked entity. The visitor
 * selects the rolling window and the metric that orders the table. The rank,
 * the rank movement and the share are for that metric. The state of the page
 * is in the URL: `timeFrame`, `metric`, `sort`, `p` and `ps`.
 */
export const RankingTablePage: FC<RankingTablePageProps> = function ({
  entity,
}) {
  const hasEthPrice = useIsMainnet() ?? false;
  const { state, updateState, isReady } = useUrlState(rankingTableParamsSchema);
  const timeFrame = state?.timeFrame ?? DEFAULT_RANKING_TIME_FRAME;
  const metric = state?.metric ?? DEFAULT_RANKING_METRIC;
  const sort = state?.sort ?? "desc";
  const page = state?.p ?? 1;
  const pageSize = isRankingPageSize(state?.ps)
    ? state.ps
    : DEFAULT_RANKING_PAGE_SIZE;

  const { data, isLoading, error } = api.rankings.get.useQuery(
    { entity, metric, timeFrame, sort, p: page, ps: pageSize },
    { enabled: isReady, ...RANKING_QUERY_OPTIONS }
  );

  if (error) {
    return <ErrorPage error={error} />;
  }

  const labels = RANKED_ENTITY_LABELS[entity];
  const isTableLoading = !isReady || isLoading;
  const totalItems = data?.totalItems;
  const totalPages =
    totalItems === undefined ? 1 : Math.ceil(totalItems / pageSize);
  // A page after the last one has no rows, but the ranking is not empty.
  // The table then stays, so that the visitor can go back to a page.
  const isEmpty = !isTableLoading && !totalItems;

  function handleSort(nextMetric: RankingMetric) {
    // A second click on the active column changes the direction. A new
    // column starts with the largest values.
    updateState({
      metric: nextMetric,
      sort: nextMetric === metric && sort === "desc" ? "asc" : "desc",
      p: undefined,
    });
  }

  const sortableHeader = (headerMetric: RankingMetric) => ({
    item: (
      <SortableHeader
        metric={headerMetric}
        activeMetric={metric}
        sort={sort}
        onSort={handleSort}
      />
    ),
    "aria-sort":
      headerMetric === metric
        ? sort === "asc"
          ? ("ascending" as const)
          : ("descending" as const)
        : undefined,
  });

  const headers: TableProps["headers"] = [
    {
      cells: [
        { item: "Rank", className: "w-[6%] text-right" },
        { item: labels.singular, className: "w-[18%]" },
        { item: "Movement", className: "w-[9%]" },
        { ...sortableHeader("blobs"), className: "w-[9%] text-right" },
        { ...sortableHeader("transactions"), className: "w-[14%] text-right" },
        { ...sortableHeader("fees"), className: "w-[15%] text-right" },
        { ...sortableHeader("usageSize"), className: "w-[12%] text-right" },
        { item: "Efficiency", className: "w-[9%] text-right" },
        {
          item: (
            <span className="inline-flex items-center justify-end gap-1">
              Share
              <HelpIcon description={SHARE_DESCRIPTION} />
            </span>
          ),
          className: "w-[8%] text-right",
        },
      ],
    },
  ];

  const rows: TableProps["rows"] = isTableLoading
    ? Array.from({ length: pageSize }, () => ({
        cells: Array.from({ length: 9 }, () => ({
          item: <Skeleton height={22} width="100%" />,
        })),
      }))
    : data?.items.map((item) => ({
        cells: [
          {
            item: item.rank ?? NO_VALUE,
            className: NUMBER_CELL_CLASS_NAME,
          },
          {
            item: <RankedEntity rollup={item.rollup} address={item.address} />,
          },
          {
            item: (
              <RankMovement
                rank={item.rank}
                previousRank={item.previousRank}
                isNew={item.isNew}
              />
            ),
          },
          {
            item: formatMetricValue(item.metrics, "blobs"),
            className: NUMBER_CELL_CLASS_NAME,
          },
          {
            item: formatMetricValue(item.metrics, "transactions"),
            className: NUMBER_CELL_CLASS_NAME,
          },
          {
            item: <FeeCell item={item} hasEthPrice={hasEthPrice} />,
            className: NUMBER_CELL_CLASS_NAME,
          },
          {
            item: formatMetricValue(item.metrics, "usageSize"),
            className: NUMBER_CELL_CLASS_NAME,
          },
          {
            item: formatEfficiency(item.metrics),
            className: NUMBER_CELL_CLASS_NAME,
          },
          {
            item: formatSharePercentage(item.share),
            className: NUMBER_CELL_CLASS_NAME,
          },
        ],
      }));

  const pagination = (
    <PageNumberPagination
      currentPage={page}
      totalPages={totalPages}
      isLoading={isTableLoading}
      onChange={(nextPage) => updateState({ p: nextPage })}
    />
  );

  return (
    <>
      <SeoMetaTags
        title={`${labels.singular} rankings`}
        description={`The ranking of the ${labels.plural.toLowerCase()} by blobs, blob transactions, fees and blob usage size, in a rolling window.`}
      />
      <div className="flex flex-col gap-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-2 text-2xl font-bold"
          >
            <NextLink
              href={routes.rankingsOverview(
                timeFrame === DEFAULT_RANKING_TIME_FRAME ? {} : { timeFrame }
              )}
              className="shrink-0 text-contentTertiary-light transition-colors hover:text-content-light dark:text-contentTertiary-dark dark:hover:text-content-dark"
            >
              Rankings
            </NextLink>
            <ChevronRightIcon
              aria-hidden="true"
              className="h-5 w-5 shrink-0 text-icon-light dark:text-icon-dark"
            />
            <span aria-current="page" className="truncate">
              {labels.plural}
            </span>
          </nav>
          <div className="w-24 shrink-0">
            <RankingTimeFrameSelector
              selected={timeFrame}
              onChange={(nextTimeFrame) =>
                updateState({ timeFrame: nextTimeFrame, p: undefined })
              }
            />
          </div>
        </div>
        <Card
          compact
          className="min-w-0"
          header={
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 text-base">
                {totalItems === undefined ? (
                  <Skeleton width={120} />
                ) : (
                  `${formatNumber(totalItems)} ${
                    totalItems === 1
                      ? labels.singular.toLowerCase()
                      : labels.plural.toLowerCase()
                  }`
                )}
              </div>
              {!isEmpty && pagination}
            </div>
          }
        >
          {isEmpty ? (
            <div className="h-[400px] sm:h-[500px]">
              <EmptyState size="lg" description="No activity in this window" />
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <Table
                className="min-w-[1100px] xl:min-w-0"
                headers={headers}
                rows={rows}
                fixedColumnsWidth
                revealRows={!isTableLoading}
              />
              <div className="flex w-full flex-col items-center gap-3 text-sm md:flex-row md:justify-between">
                <div className="flex items-center justify-start gap-2">
                  Displayed items:
                  <Listbox
                    options={PAGE_SIZE_OPTIONS}
                    selected={{ value: pageSize }}
                    onChange={({ value }) =>
                      updateState({ ps: value, p: undefined })
                    }
                  />
                </div>
                {pagination}
              </div>
            </div>
          )}
        </Card>
      </div>
    </>
  );
};

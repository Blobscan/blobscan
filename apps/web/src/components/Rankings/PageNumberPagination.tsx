import type { FC } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/20/solid";

import { Button } from "~/components/Button";
import { formatNumber } from "~/utils";

export type PageNumberPaginationProps = {
  /** The current page, from 1. */
  currentPage: number;
  totalPages: number;
  isLoading?: boolean;
  onChange: (page: number) => void;
};

// The number of pages that show on each side of the current page.
const SIBLING_COUNT = 1;

/**
 * Returns the pages that the control shows: the first page, the last page,
 * and the pages near the current page. Null is a gap between two pages.
 */
function getPageItems(currentPage: number, totalPages: number) {
  const pages = new Set([1, totalPages]);

  for (
    let page = currentPage - SIBLING_COUNT;
    page <= currentPage + SIBLING_COUNT;
    page++
  ) {
    if (page >= 1 && page <= totalPages) {
      pages.add(page);
    }
  }

  const items: (number | null)[] = [];
  let previousPage = 0;

  for (const page of [...pages].sort((a, b) => a - b)) {
    if (page - previousPage > 1) {
      items.push(null);
    }

    items.push(page);
    previousPage = page;
  }

  return items;
}

/**
 * The pagination of a list that uses page numbers (offset pagination). The
 * block, blob and transaction lists use cursors, so they use `Pagination`.
 * See docs/adr/0004-offset-pagination-for-rankings.md.
 */
export const PageNumberPagination: FC<PageNumberPaginationProps> = function ({
  currentPage,
  totalPages,
  isLoading = false,
  onChange,
}) {
  const lastPage = Math.max(1, totalPages);

  return (
    <nav aria-label="Pagination" className="flex items-center gap-1.5">
      <Button
        variant="outline"
        size="sm"
        aria-label="Previous page"
        className="inline-flex items-center"
        disabled={isLoading || currentPage <= 1}
        onClick={() => onChange(currentPage - 1)}
      >
        <ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
      </Button>
      {getPageItems(currentPage, lastPage).map((page, i) =>
        page === null ? (
          <span
            key={`gap-${i}`}
            aria-hidden="true"
            className="px-1 text-sm text-contentTertiary-light dark:text-contentTertiary-dark"
          >
            …
          </span>
        ) : (
          <Button
            key={page}
            variant={page === currentPage ? "primary" : "outline"}
            size="sm"
            aria-label={`Page ${page}`}
            aria-current={page === currentPage ? "page" : undefined}
            className="min-w-[1.75rem] tabular-nums"
            disabled={isLoading && page !== currentPage}
            onClick={() => page !== currentPage && onChange(page)}
          >
            {formatNumber(page)}
          </Button>
        )
      )}
      <Button
        variant="outline"
        size="sm"
        aria-label="Next page"
        className="inline-flex items-center"
        disabled={isLoading || currentPage >= lastPage}
        onClick={() => onChange(currentPage + 1)}
      >
        <ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
      </Button>
    </nav>
  );
};

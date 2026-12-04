import { useState } from "react";
import type { FC } from "react";
import Skeleton from "react-loading-skeleton";

import dayjs from "@blobscan/dayjs";

import { BlockStatusBadge } from "~/components/Badges/BlockStatusBadge";
import { CategoryBadge } from "~/components/Badges/CategoryBadge";
import { CountBadge } from "~/components/Badges/CountBadge";
import { RollupBadge } from "~/components/Badges/RollupBadge";
import { Card } from "~/components/Cards/Card";
import { Copyable } from "~/components/Copyable";
import { Link } from "~/components/Link";
import { Pagination } from "~/components/Pagination";
import { Table } from "~/components/Table";
import type { TimestampFormat } from "~/components/Toggles";
import { TimestampToggle } from "~/components/Toggles";
import { routes } from "~/routes";
import type { BlobV2, Pagination as PaginationData } from "~/types";
import { formatTimestamp, shortenHash } from "~/utils";

const COLUMNS_NUMBER = 7;

type BlobTransactionsTableProps = {
  // The positions of the blob in the shown page, newest first. `undefined`
  // while the page loads.
  transactions?: BlobV2["transactions"];
  pagination?: PaginationData;
  // The number of the shown page, starting from 1.
  page: number;
  pageSize: number;
  // The number of positions in canonical blocks. `undefined` until it is
  // known.
  totalTransactions?: number;
  loading: boolean;
  error?: string;
  // Gets the cursor of the new page and its number. The cursor is `null` for
  // the first page.
  onPageChange: (cursor: string | null, page?: number) => void;
};

/**
 * The transactions of a blob, in a card under the blob details. The columns
 * have the values that the details show for a blob in one transaction. The
 * card has the cursor pagination of the other tables in its header.
 */
export const BlobTransactionsTable: FC<BlobTransactionsTableProps> = function ({
  transactions,
  pagination,
  page,
  pageSize,
  totalTransactions,
  loading,
  error,
  onPageChange,
}) {
  const [timeFormat, setTimeFormat] = useState<TimestampFormat>("relative");

  return (
    <Card
      header={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            Transactions
            <CountBadge count={totalTransactions} size="sm" />
          </div>
          {totalTransactions !== 0 && (
            <div className="w-full self-center sm:w-auto">
              <Pagination
                pagination={pagination}
                hasCursor={page > 1}
                isLoading={loading}
                currentPage={page}
                pageSize={pageSize}
                totalItems={totalTransactions}
                onChange={onPageChange}
              />
            </div>
          )}
        </div>
      }
    >
      {/* A blob is always in a transaction. If no transaction is in a
          canonical block, the blob is only in reorged blocks. */}
      {totalTransactions === 0 ? (
        <span className="text-contentSecondary-light dark:text-surfaceContentSecondary-dark">
          This blob is only in reorged blocks.
        </span>
      ) : (
        <div className="flex flex-col gap-4">
          <Table
            className="min-w-[800px] xl:min-w-0"
            fixedColumnsWidth
            headers={[
              {
                cells: [
                  { item: "", className: "w-[5%]" },
                  { item: "Transaction Hash", className: "w-[23%]" },
                  { item: "Block Number", className: "w-[13%]" },
                  {
                    item: (
                      <TimestampToggle
                        format={timeFormat}
                        onChange={setTimeFormat}
                      />
                    ),
                    className: "w-[17%]",
                  },
                  { item: "Status", className: "w-[14%]" },
                  { item: "Category", className: "w-[16%]" },
                  { item: "Position", className: "w-[12%]" },
                ],
              },
            ]}
            rows={
              transactions
                ? transactions.map(
                    ({
                      txHash,
                      index,
                      blockNumber,
                      blockTimestamp,
                      transaction,
                    }) => ({
                      cells: [
                        {
                          className: "px-2",
                          item:
                            transaction?.category === "rollup" &&
                            transaction.rollup ? (
                              <RollupBadge
                                rollup={transaction.rollup}
                                compact
                              />
                            ) : null,
                        },
                        {
                          item: (
                            <Copyable
                              value={txHash}
                              tooltipText="Copy transaction hash"
                            >
                              <Link href={routes.tx(txHash)}>
                                {shortenHash(txHash, 8)}
                              </Link>
                            </Copyable>
                          ),
                        },
                        {
                          item: (
                            <Copyable
                              value={blockNumber.toString()}
                              tooltipText="Copy block number"
                            >
                              <Link href={routes.block(blockNumber)}>
                                {blockNumber}
                              </Link>
                            </Copyable>
                          ),
                        },
                        {
                          item:
                            timeFormat === "relative"
                              ? formatTimestamp(blockTimestamp, true)
                              : dayjs(blockTimestamp).format(
                                  "YYYY-MM-DD HH:mm:ss"
                                ),
                        },
                        {
                          item: <BlockStatusBadge blockNumber={blockNumber} />,
                        },
                        {
                          // The first column shows the rollup.
                          item: transaction ? (
                            <CategoryBadge category={transaction.category} />
                          ) : null,
                        },
                        { item: index },
                      ],
                    })
                  )
                : error
                ? []
                : Array.from({ length: pageSize }, () => ({
                    cells: Array.from({ length: COLUMNS_NUMBER }, (_, i) => ({
                      item: <Skeleton key={i} height={22} width="100%" />,
                    })),
                  }))
            }
          />
          {error && (
            <span className="text-sm text-error-600 dark:text-error-300">
              {error}
            </span>
          )}
        </div>
      )}
    </Card>
  );
};

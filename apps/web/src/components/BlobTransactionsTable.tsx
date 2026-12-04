import { useState } from "react";
import type { FC } from "react";

import dayjs from "@blobscan/dayjs";

import { CountBadge } from "~/components/Badges/CountBadge";
import { RollupBadge } from "~/components/Badges/RollupBadge";
import { Button } from "~/components/Button";
import { Card } from "~/components/Cards/Card";
import { Copyable } from "~/components/Copyable";
import { Link } from "~/components/Link";
import { Table } from "~/components/Table";
import type { TimestampFormat } from "~/components/Toggles";
import { TimestampToggle } from "~/components/Toggles";
import { routes } from "~/routes";
import type { BlobV2 } from "~/types";
import { formatTimestamp, shortenHash, toChecksumAddress } from "~/utils";

type BlobTransactionsTableProps = {
  // The loaded positions of the blob, newest first.
  transactions: BlobV2["transactions"];
  // The number of positions in canonical blocks. `undefined` until it is
  // known.
  totalTransactions?: number;
  hasMore: boolean;
  loadingMore: boolean;
  // The number of rows that "Show more" adds.
  pageSize: number;
  error?: string;
  onShowMore: () => void;
};

/**
 * The transactions of a blob, in a card under the blob details. The table
 * shows the loaded pages, and "Show more" loads the next page.
 */
export const BlobTransactionsTable: FC<BlobTransactionsTableProps> = function ({
  transactions,
  totalTransactions,
  hasMore,
  loadingMore,
  pageSize,
  error,
  onShowMore,
}) {
  const [timeFormat, setTimeFormat] = useState<TimestampFormat>("relative");
  const remaining =
    totalTransactions === undefined
      ? undefined
      : totalTransactions - transactions.length;

  return (
    <Card
      header={
        <div className="flex flex-wrap items-center gap-2">
          Transactions
          <CountBadge count={totalTransactions} size="sm" />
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
                  { item: "Transaction Hash", className: "w-[24%]" },
                  { item: "Block Number", className: "w-[15%]" },
                  {
                    item: (
                      <TimestampToggle
                        format={timeFormat}
                        onChange={setTimeFormat}
                      />
                    ),
                    className: "w-[20%]",
                  },
                  { item: "From", className: "w-[22%]" },
                  { item: "Position", className: "w-[14%]" },
                ],
              },
            ]}
            rows={transactions.map(
              ({
                txHash,
                index,
                blockNumber,
                blockTimestamp,
                transaction,
              }) => ({
                cells: [
                  {
                    item: transaction?.rollup ? (
                      <RollupBadge rollup={transaction.rollup} compact />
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
                        : dayjs(blockTimestamp).format("YYYY-MM-DD HH:mm:ss"),
                  },
                  {
                    item: transaction ? (
                      <Copyable
                        value={transaction.from}
                        tooltipText="Copy address"
                      >
                        <Link href={routes.address(transaction.from)}>
                          {shortenHash(toChecksumAddress(transaction.from), 6)}
                        </Link>
                      </Copyable>
                    ) : null,
                  },
                  { item: index },
                ],
              })
            )}
          />
          {(hasMore || error) && (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {hasMore && totalTransactions !== undefined && (
                <span className="text-contentSecondary-light dark:text-surfaceContentSecondary-dark">
                  Showing {transactions.length.toLocaleString()} of{" "}
                  {totalTransactions.toLocaleString()}
                </span>
              )}
              {hasMore && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={loadingMore}
                  onClick={onShowMore}
                >
                  {loadingMore
                    ? "Loading..."
                    : remaining !== undefined && remaining > 0
                    ? `Show ${Math.min(
                        pageSize,
                        remaining
                      ).toLocaleString()} more`
                    : "Show more"}
                </Button>
              )}
              {error && (
                <span className="text-error-600 dark:text-error-300">
                  {error}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
};

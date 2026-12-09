import { useMemo, useState } from "react";
import type { NextPage } from "next";

import type { EtherUnit } from "@blobscan/eth-format";

import { CountBadge } from "~/components/Badges/CountBadge";
import { RollupBadge } from "~/components/Badges/RollupBadge";
import { RollupBadgeGroup } from "~/components/Badges/RollupBadgeGroup";
import { StorageBadge } from "~/components/Badges/StorageBadge";
import { BlobLink } from "~/components/BlobLink";
import { ListControlBar } from "~/components/ControlBars/ListControlBar";
import { Copyable } from "~/components/Copyable";
import { BlobGasUsageDisplay } from "~/components/Displays/BlobGasUsageDisplay";
import { BlobUsageDisplay } from "~/components/Displays/BlobUsageDisplay";
import { Header } from "~/components/Header";
import { Link } from "~/components/Link";
import { PaginatedTable } from "~/components/PaginatedTable";
import { BlockRowPreview } from "~/components/RowPreviews/BlockRowPreview";
import { SeoMetaTags } from "~/components/SeoMetaTags";
import { Table } from "~/components/Table";
import type { TableRow as TableRowType } from "~/components/Table";
import { TableAmount } from "~/components/Table/Amount";
import type { TimestampFormat } from "~/components/Toggles";
import { TimestampToggle } from "~/components/Toggles";
import { api } from "~/api-client";
import { useChain } from "~/hooks/useChain";
import { useListPageParams } from "~/hooks/useListPageParams";
import ErrorPage from "~/pages/_error";
import { routes } from "~/routes";
import type {
  BlockWithExpandedBlobsAndTransactions,
  Pagination,
  Rollup,
} from "~/types";
import type { ByteUnit } from "~/utils";
import { normalizeTimestamp, pluralize, shortenHash } from "~/utils";

const BYTES_UNIT: ByteUnit = "KiB";
const ETHER_UNIT: EtherUnit = "Gwei";

/** The open row of a block shows at most this number of blobs. */
const MAX_EXPANDED_BLOBS = 6;

/**
 * The open row has 4 columns. A full line sets this number, because a fixed
 * table layout makes a column for each spanned cell.
 */
const EXPANDED_COLUMN_COUNT = 4;

/**
 * The rows of the open block: one line for each transaction, with its blobs
 * under it. After `MAX_EXPANDED_BLOBS` blobs, a link goes to the block page.
 */
function getGroupedBlobRows(
  transactions: BlockWithExpandedBlobsAndTransactions["transactions"],
  blockNumber: number
): TableRowType[] {
  const rows: TableRowType[] = [];
  const blobCount = transactions.reduce((acc, tx) => acc + tx.blobs.length, 0);
  let shownBlobs = 0;

  for (const { hash, rollup, category, blobs } of transactions) {
    if (shownBlobs >= MAX_EXPANDED_BLOBS) {
      break;
    }

    rows.push({
      cells: [
        {
          colSpan: EXPANDED_COLUMN_COUNT,
          className: "bg-primary-100/60 dark:bg-coolGray-100/60",
          item: (
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] uppercase tracking-[0.06em] text-contentTertiary-light dark:text-coolGray-600">
                Tx
              </span>
              <Copyable value={hash} tooltipText="Copy transaction hash">
                <Link href={routes.tx(hash)}>{shortenHash(hash, 8)}</Link>
              </Copyable>
              {category === "rollup" && rollup && (
                <RollupBadge rollup={rollup} size="xs" />
              )}
              <span className="text-xs">
                {blobs.length} {pluralize("blob", blobs.length)}
              </span>
            </div>
          ),
        },
      ],
    });

    blobs.forEach(
      ({ dataStorageReferences, versionedHash, size, usageSize }, index) => {
        if (shownBlobs >= MAX_EXPANDED_BLOBS) {
          return;
        }

        shownBlobs++;
        rows.push({
          cells: [
            { item: index, className: "pl-4" },
            {
              item: (
                <Copyable
                  value={versionedHash}
                  tooltipText="Copy blob versioned hash"
                >
                  <BlobLink
                    versionedHash={versionedHash}
                    position={{ txHash: hash, index }}
                  >
                    {shortenHash(versionedHash, 27)}
                  </BlobLink>
                </Copyable>
              ),
            },
            {
              item: (
                <BlobUsageDisplay
                  variant="inline"
                  blobSize={size}
                  blobUsage={usageSize}
                  byteUnit={BYTES_UNIT}
                  hideUnit
                />
              ),
            },
            {
              item: dataStorageReferences && (
                <div className="flex items-center gap-2">
                  {dataStorageReferences.map(({ storage, url }) => (
                    <StorageBadge
                      key={storage}
                      storage={storage}
                      url={url}
                      compact
                    />
                  ))}
                </div>
              ),
            },
          ],
        });
      }
    );
  }

  if (blobCount > shownBlobs) {
    rows.push({
      cells: [
        {
          colSpan: EXPANDED_COLUMN_COUNT,
          className: "border-none",
          item: (
            <Link href={routes.block(blockNumber)}>
              Show all {blobCount} blobs on the block page
            </Link>
          ),
        },
      ],
    });
  }

  return rows;
}

const Blocks: NextPage = function () {
  const chain = useChain();
  const { pagination, filterParams, sort, isReady } = useListPageParams();
  const {
    data: blocksData,
    isLoading: blocksIsLoading,
    error: blocksError,
  } = api.block.getAllByCursor.useQuery<{
    blocks: BlockWithExpandedBlobsAndTransactions[];
    pagination: Pagination;
  }>(
    {
      ...pagination,
      ...filterParams,
      sort,
      expand: "transaction,blob",
    },
    { enabled: isReady }
  );
  const { data: countData, error: countError } = api.block.getCount.useQuery(
    filterParams,
    {
      enabled: isReady,
    }
  );
  const { blocks } = blocksData || {};
  const error = blocksError ?? countError;
  const [timeFormat, setTimeFormat] = useState<TimestampFormat>("relative");
  const blockHeaders = [
    {
      cells: [
        {
          item: "",
          className: "w-[5.57%]",
        },
        {
          item: "Block number",
          className: "w-[8.22%]",
        },
        {
          item: (
            <TimestampToggle format={timeFormat} onChange={setTimeFormat} />
          ),
          className: "w-[11.85%]",
        },
        {
          item: "Slot",
          className: "w-[10.45%]",
        },
        {
          item: "Txs",
          className: "w-[4.60%]",
        },
        {
          item: "Blobs",
          className: "w-[5.78%]",
        },
        {
          item: `Blob Usage (${BYTES_UNIT})`,
          className: "w-[15.33%]",
        },
        {
          item: "Blob Gas Usage",
          className: "w-[12.19%]",
        },

        {
          item: `Blob Base Fees (${ETHER_UNIT})`,
          className: "text-right w-[11.85%]",
        },
        {
          item: `Blob Gas Price (${ETHER_UNIT})`,
          className: "text-right w-[11.15%]",
        },
      ],
    },
  ];

  const blocksRows = useMemo(() => {
    if (!blocks || !chain) {
      return;
    }

    return blocks.map(
      ({
        blobGasPrice,
        blobGasUsed,
        blobGasBaseFee,
        number,
        slot,
        timestamp,
        transactions,
      }) => {
        const blobParams = chain.getActiveForkBySlot(slot).blobParams;
        const formattedTimestamp = normalizeTimestamp(timestamp);
        const blobCount = transactions?.reduce(
          (acc, tx) => acc + tx.blobs.length,
          0
        );
        const totalBlobSize = transactions
          ?.flatMap((tx) => tx.blobs)
          .reduce((acc, { size }) => acc + size, 0);
        const totalBlobUsage = transactions
          ?.flatMap((tx) => tx.blobs)
          .reduce((acc, { usageSize }) => acc + usageSize, 0);
        const rollupToAmount = transactions.reduce<
          Partial<Record<Rollup, number>>
        >((amounts, { rollup }) => {
          if (!rollup) {
            return amounts;
          }
          const amount = amounts[rollup] ?? 0;

          amounts[rollup] = amount + 1;

          return amounts;
        }, {} as Partial<Record<Rollup, number>>);

        return {
          cells: [
            {
              item: <RollupBadgeGroup amounts={rollupToAmount} />,
              className: "!overflow-visible",
            },
            {
              item: (
                <Copyable
                  value={number.toString()}
                  tooltipText="Copy block number"
                >
                  <Link href={routes.block(number)}>{number}</Link>
                </Copyable>
              ),
            },
            {
              item:
                timeFormat === "relative"
                  ? formattedTimestamp.fromNow()
                  : formattedTimestamp.format("YYYY-MM-DD HH:mm:ss"),
            },
            {
              item: (
                <Copyable value={slot.toString()} tooltipText="Copy Slot">
                  {slot}
                </Copyable>
              ),
            },
            {
              item: (
                <span className="text-contentSecondary-light dark:text-contentSecondary-dark">
                  {transactions.length}
                </span>
              ),
            },
            {
              item: (
                <span className="text-contentSecondary-light dark:text-contentSecondary-dark">
                  {blobCount}
                </span>
              ),
            },
            {
              item: (
                <BlobUsageDisplay
                  blobSize={totalBlobSize}
                  blobUsage={totalBlobUsage}
                  byteUnit={BYTES_UNIT}
                  hideUnit
                />
              ),
            },
            {
              item: (
                <BlobGasUsageDisplay
                  blobParams={blobParams}
                  blobGasUsed={blobGasUsed}
                  width={100}
                  variant="minimal"
                />
              ),
            },
            {
              item: <TableAmount weiAmount={blobGasBaseFee} />,
            },
            {
              item: <TableAmount weiAmount={blobGasPrice} />,
            },
          ],
          expandItem: (
            <Table
              fixedColumnsWidth
              className="mb-4 mt-2 rounded-lg bg-primary-50 px-8 dark:bg-primary-800"
              size="xs"
              alignment="left"
              headers={[
                {
                  cells: [
                    { item: "Position", className: "w-[10%]" },
                    { item: "Blob Versioned Hash", className: "w-[44%]" },
                    { item: `Usage (${BYTES_UNIT})` },
                    { item: "Storages", className: "w-[16%]" },
                  ],
                  className: "dark:border-border-dark/20",
                  sticky: true,
                },
              ]}
              rows={getGroupedBlobRows(transactions, number)}
            />
          ),
          previewItem: (
            <BlockRowPreview
              number={number}
              slot={slot}
              time={formattedTimestamp.fromNow()}
              transactions={transactions}
              blobParams={blobParams}
              blobGasBaseFee={blobGasBaseFee}
              blobGasPrice={blobGasPrice}
              etherUnit={ETHER_UNIT}
            />
          ),
        };
      }
    );
  }, [blocks, timeFormat, chain]);

  if (error) {
    return <ErrorPage error={error} />;
  }

  return (
    <>
      <SeoMetaTags
        title="Blocks"
        description="Browse and explore all blocks containing EIP-4844 blob transactions."
      />
      <Header>
        <div className="flex items-center gap-2">
          <span>Blocks</span>
          <CountBadge count={countData?.totalBlocks} />
        </div>
      </Header>
      <ListControlBar />
      <PaginatedTable
        emptyStateDescription="No Blocks"
        isLoading={!isReady || blocksIsLoading}
        headers={blockHeaders}
        rows={blocksRows}
        pagination={blocksData?.pagination}
        totalItems={countData?.totalBlocks}
        paginationData={pagination}
        isExpandable
      />
    </>
  );
};

export default Blocks;

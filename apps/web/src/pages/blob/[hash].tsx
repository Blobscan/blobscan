import { useEffect, useMemo, useState } from "react";
import type { NextPage } from "next";
import { useRouter } from "next/compat/router";

import { DetailsValueSkeleton } from "~/components/DetailsValueSkeleton";
import ErrorPage from "~/pages/_error";
import "react-loading-skeleton/dist/skeleton.css";
import { skipToken, useQuery } from "@tanstack/react-query";
import classNames from "classnames";

import type { Decoder } from "@blobscan/blob-decoder";
import dayjs from "@blobscan/dayjs";

import {
  BLOB_EXPAND,
  BLOB_QUERY_OPTIONS,
  toBlobPageQueryInput,
} from "~/utils/blob-page";
import { BlockStatusBadge } from "~/components/Badges/BlockStatusBadge";
import { CategoryBadge } from "~/components/Badges/CategoryBadge";
import { CountBadge } from "~/components/Badges/CountBadge";
import { RollupBadge } from "~/components/Badges/RollupBadge";
import { StorageBadge } from "~/components/Badges/StorageBadge";
import { BlobViewer, DEFAULT_BLOB_VIEW_MODES } from "~/components/BlobViewer";
import type { BlobViewMode } from "~/components/BlobViewer";
import { ErrorMessage } from "~/components/BlobViewer/ErrorMessage";
import { Button } from "~/components/Button";
import { Card } from "~/components/Cards/Card";
import { CopyToClipboard } from "~/components/CopyToClipboard";
import { Copyable } from "~/components/Copyable";
import { BlobUsageDisplay } from "~/components/Displays/BlobUsageDisplay";
import type { DetailsLayoutProps } from "~/components/Layouts/DetailsLayout";
import { DetailsLayout } from "~/components/Layouts/DetailsLayout";
import { Link } from "~/components/Link";
import { NavArrow } from "~/components/NavArrow";
import type { SelectOption } from "~/components/Selects";
import { Listbox } from "~/components/Selects";
import { SeoMetaTags } from "~/components/SeoMetaTags";
import { api } from "~/api-client";
import { useAdjacentBlobNavigation } from "~/hooks/useAdjacentBlobNavigation";
import { useBreakpoint } from "~/hooks/useBreakpoint";
import { routes } from "~/routes";
import { versionedHashSchema } from "~/schemas/utils";
import {
  formatBytes,
  formatTimestamp,
  isValidDecoder,
  TIMESTAMP_FORMAT,
} from "~/utils";

const FIELD_HELP = {
  "Versioned Hash":
    "The hash that identifies this blob commitment. The first byte identifies the commitment version.",
  Status: "The finality status of the block that contains this item.",
  Block: "The block that contains this item.",
  Transaction: "The transaction that includes this blob.",
  Timestamp: "The time of the block that contains this item.",
  Category:
    "Rollup when the transaction posts blobs for a known rollup. Other when it does not.",
  "Position In Transaction":
    "The position of this blob in the transaction, starting from zero.",
  Commitment: "The KZG cryptographic commitment to the blob data.",
  Proof:
    "The KZG proof used to verify that the blob data matches its commitment.",
  Size: "The full size of this blob, including padding bytes.",
  Usage:
    "The size of this blob after trailing zero bytes are removed. The percentage compares this size with the full blob size.",
  Storages: "The storage services that provide a copy of this blob data.",
};

const Blob: NextPage = function () {
  const router = useRouter();
  const breakpoint = useBreakpoint();
  const id = (router?.query.hash as string | undefined) ?? "0";
  const positionTxHash = router?.query.tx as string | undefined;
  const positionIndex =
    typeof router?.query.index === "string"
      ? Number(router.query.index)
      : undefined;
  const {
    data: blob,
    dataUpdatedAt: blobUpdatedAt,
    isFetching: blobFetching,
    error,
  } = api.blob.getByBlobIdV2.useQuery(toBlobPageQueryInput(id), {
    ...BLOB_QUERY_OPTIONS,
    enabled: router?.isReady,
  });
  // The blob has the first page of its transactions in canonical blocks,
  // newest first. The next pages come from `getTransactionsByBlobId`, which
  // does not repeat the blob. They start at the `nextCursor` of the blob, and
  // the page requests them only when the user clicks "Show more".
  const firstPageNextCursor = blob?.pagination.nextCursor ?? null;
  // The blob for which the user clicked "Show more". The page component stays
  // mounted when the user goes to another blob, so a boolean would load the
  // next page of the new blob with no click.
  const [moreTransactionsBlob, setMoreTransactionsBlob] = useState<string>();
  const moreTransactionsRequested =
    !!blob && moreTransactionsBlob === blob.versionedHash;
  const {
    data: transactionPages,
    error: transactionsError,
    fetchNextPage: fetchMoreTransactions,
    hasNextPage,
    isFetching: moreTransactionsFetching,
    refetch: retryMoreTransactions,
  } = api.blob.getTransactionsByBlobId.useInfiniteQuery(
    firstPageNextCursor && moreTransactionsRequested
      ? { id, expand: BLOB_EXPAND }
      : skipToken,
    {
      ...BLOB_QUERY_OPTIONS,
      initialCursor: firstPageNextCursor ?? undefined,
      getNextPageParam: ({ pagination }) => pagination.nextCursor ?? undefined,
    }
  );
  // Only a blob with more than one page needs a count. The blob gives the
  // others: all their transactions are in the first page.
  const { data: transactionCountPage } =
    api.blob.getTransactionsByBlobId.useQuery(
      firstPageNextCursor ? { id, ps: 1, count: true } : skipToken,
      BLOB_QUERY_OPTIONS
    );
  const transactions = useMemo(
    () => [
      ...(blob?.transactions ?? []),
      ...(transactionPages?.pages ?? []).flatMap(
        ({ transactions }) => transactions
      ),
    ],
    [blob, transactionPages]
  );
  // Until the first of the next pages arrives, `hasNextPage` is `false`. Thus
  // the cursor of the blob tells if there are more transactions, so that the
  // button stays and shows "Loading...".
  const hasMoreTransactions = transactionPages
    ? hasNextPage
    : !!firstPageNextCursor;
  const moreTransactionsLoading =
    moreTransactionsRequested && moreTransactionsFetching;
  const allTransactionsLoaded = !!blob && !hasMoreTransactions;
  const transactionCount = firstPageNextCursor
    ? transactionCountPage?.totalTransactions
    : blob?.transactions.length;
  // The first page has the page size of the API when there are more pages.
  const transactionsPageSize = blob?.transactions.length ?? 0;
  const showMoreTransactions = () => {
    if (!moreTransactionsRequested) {
      setMoreTransactionsBlob(blob?.versionedHash);
    } else if (!transactionPages) {
      // The first request of the next pages failed.
      void retryMoreTransactions();
    } else {
      void fetchMoreTransactions();
    }
  };

  // A blob can be in more than one transaction, and more than one time in the
  // same transaction. Thus the navigation uses the position in the URL. If the
  // URL has no position, the navigation uses the first position in the list of
  // the blob. The list starts with the newest block.
  const position = useMemo(() => {
    if (!blob) {
      return undefined;
    }

    // The URL position can be in a transaction that is not loaded yet, so it
    // is used unless the whole list is loaded and does not have it.
    // `getAdjacentBlob` gets the versioned hash of the blob too, and fails if
    // the position does not have this blob.
    if (
      positionTxHash &&
      positionIndex !== undefined &&
      Number.isInteger(positionIndex) &&
      (!allTransactionsLoaded ||
        transactions.some(
          ({ txHash, index }) =>
            txHash === positionTxHash && index === positionIndex
        ))
    ) {
      return { txHash: positionTxHash, index: positionIndex };
    }

    const newest = transactions[0];

    return typeof newest?.index === "number"
      ? { txHash: newest.txHash, index: newest.index }
      : undefined;
  }, [
    blob,
    transactions,
    allTransactionsLoaded,
    positionTxHash,
    positionIndex,
  ]);
  const {
    prevBlob,
    nextBlob,
    loading: adjacentBlobLoading,
    error: adjacentBlobError,
    navigate: handleNavClick,
  } = useAdjacentBlobNavigation({ blob, blobUpdatedAt, position });
  const { data: blobData, error: blobDataError } = useQuery({
    queryKey: ["blob-data", id],
    queryFn: async () => {
      if (!blob || !blob.dataStorageReferences.length) {
        return null;
      }

      for (const { storage, url } of blob.dataStorageReferences) {
        if (!url) {
          continue;
        }

        try {
          const response = await fetch(
            `/api/blob-data?storage=${storage}&url=${encodeURIComponent(url)}`
          );

          if (!response.ok) {
            const error = await response.json();
            throw new Error(
              error.message ?? "Couldn't retrieve blob data: unknown reason"
            );
          }

          const blobBytes = await response.arrayBuffer();

          return `0x${Buffer.from(blobBytes).toString("hex")}`;
        } catch (err) {
          console.warn(
            `Failed to fetch data of blob "${id}" from storage ${storage}:`,
            err
          );

          continue;
        }
      }

      throw new Error(`Failed to fetch data of blob "${id}" from any storage`);
    },
    // A cached blob can have expired signed URLs. When the page gets the blob
    // again, wait for the new URLs before the page gets the blob data.
    enabled: !!blob && !blobFetching,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const [selectedBlobViewMode, setSelectedBlobViewMode] =
    useState<BlobViewMode>("Raw");
  const decoder = transactions.find(
    ({ transaction }) =>
      transaction?.rollup && isValidDecoder(transaction.rollup)
  )?.transaction?.rollup as Decoder | undefined;
  const blobViewModes: BlobViewMode[] = [
    ...(blob && decoder ? ["Decoded" as BlobViewMode] : []),
    ...DEFAULT_BLOB_VIEW_MODES,
  ];
  const blobViewModesOptions: SelectOption<BlobViewMode>[] = blobViewModes.map(
    (blobViewMode) => ({ value: blobViewMode })
  );

  useEffect(() => {
    if (!decoder) {
      setSelectedBlobViewMode((mode) => (mode === "Decoded" ? "Raw" : mode));

      return;
    }

    setSelectedBlobViewMode("Decoded");
  }, [decoder]);

  if (error) {
    const idType = versionedHashSchema.safeParse(id).success
      ? "versioned hash"
      : "KZG commitment";
    return (
      <ErrorPage
        error={error}
        overrides={{
          NOT_FOUND: {
            title: "Blob Not Found",
            description: `We couldn't find a blob matching this ${idType}.`,
          },
          BAD_REQUEST: {
            title: "Invalid Blob ID",
            description: `The blob ID you are looking for is invalid. Check is a correct versioned hash or KZG commitment.`,
          },
        }}
      />
    );
  }

  const detailsFields: DetailsLayoutProps["fields"] = [];

  if (blob) {
    // The blob has its first page, so the count is known for a blob with one
    // page. For a blob with more pages, the count comes later, but the blob is
    // then not in one transaction.
    const isUnique = transactionCount === 1;

    detailsFields.push({
      name: "Versioned Hash",
      value: (
        <Copyable
          value={blob.versionedHash}
          tooltipText="Copy versioned hash"
        />
      ),
    });

    if (transactions[0]) {
      detailsFields.push({
        name: "Status",
        value: <BlockStatusBadge blockNumber={transactions[0].blockNumber} />,
      });
    }

    if (isUnique && transactions[0]) {
      const { blockNumber, blockTimestamp, txHash, index, transaction } =
        transactions[0];
      const { rollup, category } = transaction ?? {};

      detailsFields.push(
        {
          name: "Block",
          value: (
            <div className="flex items-center gap-2 truncate">
              <Link href={routes.block(blockNumber)}>{blockNumber}</Link>
              <CopyToClipboard
                value={blockNumber}
                tooltipText="Copy block number"
              />
            </div>
          ),
        },
        {
          name: "Transaction",
          value: (
            <div className="flex items-center gap-2 truncate" title={txHash}>
              {<Link href={routes.tx(txHash)}>{txHash}</Link>}
              <CopyToClipboard value={txHash} tooltipText="Copy tx hash" />
            </div>
          ),
        },
        {
          name: "Timestamp",
          value: (
            <div className="whitespace-break-spaces">
              {formatTimestamp(blockTimestamp)}
            </div>
          ),
        }
      );

      if (category) {
        detailsFields.push({
          name: "Category",
          value: (
            <CategoryBadge category={category} rollup={rollup ?? undefined} />
          ),
        });
      }

      detailsFields.push({
        name: "Position In Transaction",
        value: index,
      });
    }

    detailsFields.push(
      {
        name: "Commitment",
        value: (
          <Copyable value={blob.commitment} tooltipText="Copy commitment" />
        ),
      },
      {
        name: "Proof",
        value: <Copyable value={blob.proof} tooltipText="Copy proof" />,
      },
      {
        name: "Size",
        value: formatBytes(blob.size),
      },
      {
        name: "Usage",
        value: (
          <BlobUsageDisplay
            blobSize={blob.size}
            blobUsage={blob.usageSize}
            variant="minimal"
            width="full"
          />
        ),
      }
    );

    if (blob.dataStorageReferences.length > 0) {
      detailsFields.push({
        name: "Storages",
        value: (
          <div className="flex flex-wrap items-center gap-2">
            {blob.dataStorageReferences.map(({ storage, url }) => (
              <StorageBadge key={storage} storage={storage} url={url} />
            ))}
          </div>
        ),
      });
    }

    if (!isUnique) {
      const remainingTransactions =
        transactionCount === undefined
          ? undefined
          : transactionCount - transactions.length;
      const rollupTxsExist = transactions.some(
        ({ transaction }) => !!transaction?.rollup
      );

      detailsFields.push({
        name: (
          <div className="flex flex-wrap items-center gap-2">
            Blocks And Transactions
            <CountBadge count={transactionCount} size="sm" />
          </div>
        ),
        value: (
          <div className="flex flex-col gap-6 md:gap-3">
            {/* A blob is always in a transaction. If no transaction is in a
                canonical block, the blob is only in reorged blocks. */}
            {transactionCount === 0 && (
              <span className="text-contentSecondary-light dark:text-surfaceContentSecondary-dark">
                This blob is only in reorged blocks.
              </span>
            )}
            {transactions.map(
              ({ txHash, blockNumber, blockTimestamp, transaction }) => (
                <div
                  key={`${txHash}-${blockNumber}`}
                  className="flex-start flex max-w-full flex-col gap-1 2xl:flex-row 2xl:items-center"
                >
                  <div className="flex w-[100px]">
                    <div className="flex items-center gap-1">
                      <Link href={routes.block(blockNumber)}>
                        {blockNumber}
                      </Link>
                      <CopyToClipboard
                        value={blockNumber}
                        tooltipText="Copy block number"
                      />
                    </div>
                  </div>
                  <div
                    className={classNames("flex w-full items-center gap-2 ", {
                      "lg:w-[580px]": !rollupTxsExist,
                      "lg:w-[600px]": rollupTxsExist,
                    })}
                  >
                    {transaction?.rollup ? (
                      <RollupBadge rollup={transaction.rollup} compact />
                    ) : rollupTxsExist ? (
                      <div className="hidden size-4 md:block" />
                    ) : null}
                    <div
                      className="flex items-center gap-1 truncate"
                      title={txHash}
                    >
                      <Link href={routes.tx(txHash)}>{txHash}</Link>
                      <CopyToClipboard
                        value={txHash}
                        tooltipText="Copy tx hash"
                      />
                    </div>
                  </div>
                  {dayjs(blockTimestamp).format(
                    breakpoint === "sm" ? "YY/MM/DD hh:mm:ss" : TIMESTAMP_FORMAT
                  )}
                </div>
              )
            )}
            {(hasMoreTransactions || transactionsError) && (
              <div className="flex flex-wrap items-center gap-3">
                {hasMoreTransactions &&
                  transactions.length > 0 &&
                  transactionCount !== undefined && (
                    <span className="text-contentSecondary-light dark:text-surfaceContentSecondary-dark">
                      Showing {transactions.length.toLocaleString()} of{" "}
                      {transactionCount.toLocaleString()}
                    </span>
                  )}
                {hasMoreTransactions && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={moreTransactionsLoading}
                    onClick={showMoreTransactions}
                  >
                    {moreTransactionsLoading
                      ? "Loading..."
                      : remainingTransactions !== undefined &&
                        remainingTransactions > 0
                      ? `Show ${Math.min(
                          transactionsPageSize,
                          remainingTransactions
                        ).toLocaleString()} more`
                      : "Show more"}
                  </Button>
                )}
                {transactionsError && (
                  <span className="text-error-600 dark:text-error-300">
                    {transactionsError.message}
                  </span>
                )}
              </div>
            )}
          </div>
        ),
      });
    }
  }

  return (
    <>
      <SeoMetaTags
        title={`Blob ${blob?.versionedHash ?? "Details"}`}
        description={`Explore blob details${
          blob ? ` for ${blob.versionedHash}` : ""
        } on Blobscan.`}
      />
      <DetailsLayout
        header={
          <div className="flex items-center justify-start gap-4">
            <NavArrow
              type="prev"
              size="lg"
              onClick={() => handleNavClick("prev")}
              tooltip="Previous Blob from This Sender"
              disabled={!position || prevBlob === null || adjacentBlobLoading}
            />
            Blob Details
            <NavArrow
              type="next"
              size="lg"
              onClick={() => handleNavClick("next")}
              tooltip="Next Blob from This Sender"
              disabled={!position || nextBlob === null || adjacentBlobLoading}
            />
            {adjacentBlobError && (
              <span className="text-sm font-normal text-error-600 dark:text-error-300">
                Couldn&apos;t load the adjacent blob
              </span>
            )}
          </div>
        }
        fields={blob ? detailsFields : undefined}
        fieldHelp={FIELD_HELP}
        loadingFields={[
          "Versioned Hash",
          { name: "Status", value: <DetailsValueSkeleton variant="badge" /> },
          "Block",
          "Transaction",
          "Timestamp",
          { name: "Category", value: <DetailsValueSkeleton variant="badge" /> },
          "Position In Transaction",
          "Commitment",
          "Proof",
          "Size",
          { name: "Usage", value: <DetailsValueSkeleton variant="bar" /> },
          { name: "Storages", value: <DetailsValueSkeleton variant="badge" /> },
        ]}
        resource={
          blob
            ? {
                type: "blob",
                value: blob.versionedHash,
              }
            : undefined
        }
      />
      <Card
        header={
          <div className="flex items-center justify-between">
            <div>Blob Data</div>
            {blob && blobData && (
              <div className="flex items-center gap-4">
                <CopyToClipboard
                  tooltipText="Copy blob data"
                  value={blobData}
                />
                <div className="flex items-center gap-2">
                  <div className="text-sm font-normal text-contentSecondary-light dark:text-contentSecondary-dark">
                    View as:
                  </div>
                  <Listbox
                    options={blobViewModesOptions}
                    selected={{
                      value: selectedBlobViewMode,
                      label: selectedBlobViewMode,
                    }}
                    onChange={(option) =>
                      option ? setSelectedBlobViewMode(option.value) : undefined
                    }
                  />
                </div>
              </div>
            )}
          </div>
        }
      >
        {blobDataError || blobData === null ? (
          <div className="text-md flex h-44 w-full items-center justify-center">
            {blobData === null ? (
              <div className="text-contentSecondary-light dark:text-contentTertiary-dark">
                Data not available yet
              </div>
            ) : (
              <ErrorMessage error={"Failed to retrieve blob data"} />
            )}
          </div>
        ) : (
          <BlobViewer
            data={blobData}
            selectedView={selectedBlobViewMode}
            decoder={decoder}
          />
        )}
      </Card>
    </>
  );
};

export default Blob;

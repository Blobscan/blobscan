import { TRPCError } from "@trpc/server";

import { Prisma } from "@blobscan/db";
import { z } from "@blobscan/zod";

import { withBlobSignedUrls } from "../../middlewares/withBlobSignedUrls";
import { withCursorPaginationSchema } from "../../middlewares/withCursorPagination";
import {
  createExpandsSchema,
  withExpands,
} from "../../middlewares/withExpands";
import {
  createBlockTypeFilter,
  withSortFilterSchema,
  withTypeFilterSchema,
} from "../../middlewares/withFilters";
import { publicProcedure } from "../../procedures";
import {
  adjacentDirectionSchema,
  adjacentSqlParts,
  normalize,
} from "../../utils";
import { senderAdjacentTxSql } from "../tx/helpers";
import { findResponseBlobV2, responseBlobV2Schema } from "./helpers";

// The key of a position: the transaction and the index of the blob in it.
const positionKeySchema = z.object({
  txHash: z.string(),
  index: z.number().int().nonnegative(),
});

const inputSchema = positionKeySchema
  .extend({
    direction: adjacentDirectionSchema,
    // The versioned hash of the blob at the position. If you give it, and the
    // position has a different blob, the request fails. Thus, a wrong position
    // (for example, from a URL) does not give the neighbour of a different blob.
    versionedHash: z.string().optional(),
  })
  // The page size of the first page of the blob. Give the `ps` of the
  // `blob.getByBlobIdV2` request of the client, so that the result matches its
  // cache entry.
  .merge(withCursorPaginationSchema.pick({ ps: true }));

const outputSchema = positionKeySchema
  .extend({
    blob: responseBlobV2Schema.transform(normalize),
  })
  .nullable();

// The default sort and type of `blob.getByBlobIdV2`. The page of the blob
// does not send them, so the adjacent blob must have its first page with these
// values to match the cache entry of the page.
const { sort: DEFAULT_SORT } = withSortFilterSchema.parse({});
const { type: DEFAULT_TYPE } = withTypeFilterSchema.parse({});

type AdjacentBlobRow = {
  txHash: string | null;
  index: number | null;
  versionedHash: string | null;
};

/**
 * Returns the previous or the next blob of the given blob position, with its
 * position. In the transaction of the position, the order is the blob index.
 * After the last blob of the transaction, the next blob is the first blob of
 * the next transaction of the same sender. Before the first blob, the previous
 * blob is the last blob of the previous transaction of the sender. The
 * transactions of the sender have the order of `tx.getSenderAdjacentTx`
 * (block timestamp, then transaction index), and the search does not return
 * transactions of reorged blocks. Returns `null` if there is no blob in that
 * direction.
 *
 * The blob has the format of `blob.getByBlobIdV2` with the same `expand` and
 * the given `ps` (the first page of the canonical transactions, newest first,
 * with `ps` rows). Thus the client can
 * put it in the cache of that query, and the page of the blob does not request
 * it again.
 *
 * One statement gets the adjacent position in the requested direction. Each
 * `LATERAL` subquery gets the values of the current position as parameters,
 * so each one is an index scan that stops at the first match:
 * - The blobs of the same transaction use the `(tx_hash, index)` primary key.
 * - The transactions of the sender use `senderAdjacentTxSql`, which
 *   `tx.getSenderAdjacentTx` also uses.
 * - The blob of the adjacent transaction uses the `(tx_hash, index)` primary
 *   key.
 */
export const getAdjacentBlob = publicProcedure
  .input(inputSchema)
  .input(createExpandsSchema(["transaction", "block"]))
  .use(withExpands)
  .output(outputSchema)
  .use(withBlobSignedUrls)
  .query(
    async ({
      ctx: { expands, prisma },
      input: { txHash, index, direction, versionedHash, ps },
    }) => {
      const { operator, order } = adjacentSqlParts(direction);
      const blobCondition = versionedHash
        ? Prisma.sql`AND bot.blob_hash = ${versionedHash}`
        : Prisma.empty;

      const [adjacent] = await prisma.$queryRaw<AdjacentBlobRow[]>`
        SELECT
          COALESCE(in_tx.tx_hash, in_sender_tx.tx_hash) AS "txHash",
          COALESCE(in_tx.index, in_sender_tx.index) AS "index",
          COALESCE(in_tx.blob_hash, in_sender_tx.blob_hash) AS "versionedHash"
        FROM (
          -- senderAdjacentTxSql needs the transaction index as cur.tx_index.
          SELECT bot.tx_hash, bot.index, t.from_id, t.block_timestamp, t.index AS tx_index
          FROM blobs_on_transactions bot
          JOIN transaction t ON t.hash = bot.tx_hash
          WHERE bot.tx_hash = ${txHash} AND bot.index = ${index} ${blobCondition}
        ) cur
        LEFT JOIN LATERAL (
          SELECT bot.tx_hash, bot.index, bot.blob_hash
          FROM blobs_on_transactions bot
          WHERE bot.tx_hash = cur.tx_hash AND bot.index ${operator} cur.index
          ORDER BY bot.index ${order}
          LIMIT 1
        ) in_tx ON true
        -- Search the transactions of the sender only when the transaction of
        -- the position has no blob in that direction. The condition uses only
        -- values of the outer row, so Postgres does not run the subquery when
        -- it is false.
        LEFT JOIN LATERAL (
          SELECT adjacent_tx.hash
          FROM (${senderAdjacentTxSql(direction)}) adjacent_tx
          WHERE in_tx.tx_hash IS NULL
        ) sender_tx ON true
        LEFT JOIN LATERAL (
          SELECT bot.tx_hash, bot.index, bot.blob_hash
          FROM blobs_on_transactions bot
          WHERE bot.tx_hash = sender_tx.hash
          ORDER BY bot.index ${order}
          LIMIT 1
        ) in_sender_tx ON true
      `;

      if (!adjacent) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: versionedHash
            ? `No blob '${versionedHash}' at index ${index} of transaction '${txHash}'.`
            : `No blob at index ${index} of transaction '${txHash}'.`,
        });
      }

      if (
        adjacent.txHash === null ||
        adjacent.index === null ||
        adjacent.versionedHash === null
      ) {
        return null;
      }

      const blob = await findResponseBlobV2(prisma, adjacent.versionedHash, {
        expands,
        blockType: createBlockTypeFilter(DEFAULT_TYPE),
        sort: DEFAULT_SORT,
        limit: ps,
      });

      if (!blob) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `No blob with versioned hash '${adjacent.versionedHash}'.`,
        });
      }

      return { txHash: adjacent.txHash, index: adjacent.index, blob };
    }
  );

import { z } from "@blobscan/zod";

import {
  withCursorPagination,
  withCursorPaginationSchema,
} from "../../middlewares/withCursorPagination";
import {
  createExpandsSchema,
  withExpands,
} from "../../middlewares/withExpands";
import {
  withFilters,
  withSortFilterSchema,
  withTypeFilterSchema,
} from "../../middlewares/withFilters";
import { publicProcedure } from "../../procedures";
import { betaOpenApiMeta, normalize } from "../../utils";
import {
  createBlobIdWhere,
  createBlobNotFoundError,
  findBlobPositionsPage,
  responseBlobPositionsPageSchema,
} from "./helpers";

const outputSchema = responseBlobPositionsPageSchema.transform(normalize);

/**
 * Lists the positions of a blob in transactions, with cursor pagination.
 * Usually, a blob is in one transaction. But some blobs are in thousands of
 * transactions, and a transaction can contain the same blob more than one
 * time. The rows have the format of the items of `GET /v2/blobs` without the
 * blob fields: `GET /v2/blobs/{id}` returns the blob with the first page, and
 * its `nextCursor` works on this route.
 */
export const getTransactionsByBlobId = publicProcedure
  .meta(
    betaOpenApiMeta(
      "/blobs/{id}/transactions",
      "retrieves the transactions of the blob with the given versioned hash or kzg commitment."
    )
  )
  .input(z.object({ id: z.string() }))
  .input(withCursorPaginationSchema)
  .use(withCursorPagination)
  .input(withSortFilterSchema.merge(withTypeFilterSchema))
  .use(withFilters)
  .input(createExpandsSchema(["transaction", "block"]))
  .use(withExpands)
  .output(outputSchema)
  .query(
    async ({
      ctx: { count, expands, filters, pagination, prisma },
      input: { id },
    }) => {
      const blob = await prisma.blob.findFirst({
        select: { versionedHash: true },
        where: createBlobIdWhere(id),
      });

      if (!blob) {
        throw createBlobNotFoundError(id);
      }

      return findBlobPositionsPage(prisma, {
        versionedHash: blob.versionedHash,
        expands,
        blockType: filters.blockType,
        sort: filters.sort,
        ...pagination,
        count,
      });
    }
  );

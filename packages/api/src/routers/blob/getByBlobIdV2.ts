import { z } from "@blobscan/zod";

import { withBlobSignedUrls } from "../../middlewares/withBlobSignedUrls";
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
  createBlobNotFoundError,
  findResponseBlobV2,
  responseBlobV2Schema,
} from "./helpers";

const outputSchema = responseBlobV2Schema.transform(normalize);

/**
 * Returns a blob and the first page of its positions in transactions. Most
 * blobs are in one transaction, so one request gives all the data of the blob
 * page. For a blob in more transactions, `pagination.nextCursor` gets the next
 * page from `GET /v2/blobs/{id}/transactions`, which does not repeat the blob.
 *
 * The route takes the list parameters of `GET /v2/blobs/{id}/transactions`,
 * but not `cursor` (the blob has only the first page) and not `count` (the
 * total depends on the list parameters, so it is not a field of the blob).
 */
export const getByBlobIdV2 = publicProcedure
  .meta(
    betaOpenApiMeta(
      "/blobs/{id}",
      "retrieves blob details for given versioned hash or kzg commitment, with the first page of its transactions. Get the next pages from /v2/blobs/{id}/transactions with pagination.nextCursor."
    )
  )
  .input(z.object({ id: z.string() }))
  .input(withCursorPaginationSchema.omit({ cursor: true, count: true }))
  .use(withCursorPagination)
  .input(withSortFilterSchema.merge(withTypeFilterSchema))
  .use(withFilters)
  .input(createExpandsSchema(["transaction", "block"]))
  .use(withExpands)
  .output(outputSchema)
  .use(withBlobSignedUrls)
  .query(
    async ({
      ctx: { expands, filters, pagination, prisma },
      input: { id },
    }) => {
      const blob = await findResponseBlobV2(prisma, id, {
        expands,
        blockType: filters.blockType,
        sort: filters.sort,
        limit: pagination.limit,
      });

      if (!blob) {
        throw createBlobNotFoundError(id);
      }

      return blob;
    }
  );

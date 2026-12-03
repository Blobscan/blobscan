import { z } from "@blobscan/zod";

import { withBlobSignedUrls } from "../../middlewares/withBlobSignedUrls";
import { publicProcedure } from "../../procedures";
import { normalize } from "../../utils";
import {
  createBlobNotFoundError,
  findBlobSummary,
  responseBlobSummarySchema,
} from "./helpers";

const inputSchema = z.object({
  id: z.string(),
});

const outputSchema = responseBlobSummarySchema.transform(normalize);

export const getByBlobIdV2 = publicProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/v2/blobs/{id}",
      tags: ["beta"],
      summary:
        "retrieves blob details for given versioned hash or kzg commitment, with the number of its transactions. List them with /v2/blobs/{id}/transactions.",
    },
  })
  .input(inputSchema)
  .output(outputSchema)
  .use(withBlobSignedUrls)
  .query(async ({ ctx: { prisma }, input: { id } }) => {
    const blob = await findBlobSummary(prisma, id);

    if (!blob) {
      throw createBlobNotFoundError(id);
    }

    return blob;
  });

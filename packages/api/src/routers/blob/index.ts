import { t } from "../../trpc-client";
import type { ProcedureConfig } from "../../types";
import { createIpfsReferences } from "./createIpfsReferences";
import { createWeaveVMReferences } from "./createWeaveVMReferences";
import { getAdjacentBlob } from "./getAdjacentBlob";
import { getAll } from "./getAll";
import { getAllByCursor } from "./getAllByCursor";
import { createBlobDataByBlobIdProcedure } from "./getBlobDataByBlobId";
import { getByBlobId } from "./getByBlobId";
import { getCount } from "./getCount";
import { getSummaryByBlobId } from "./getSummaryByBlobId";
import { getTransactionsByBlobId } from "./getTransactionsByBlobId";

export type BlobRouterConfig = {
  blobDataProcedure: ProcedureConfig;
};

export function createBlobRouter(config?: BlobRouterConfig) {
  return t.router({
    createIpfsReferences,
    createWeaveVMReferences,
    getAdjacentBlob,
    getAll,
    getAllByCursor,
    getByBlobId,
    getSummaryByBlobId,
    getCount,
    getTransactionsByBlobId,
    getBlobDataByBlobId: createBlobDataByBlobIdProcedure(
      config?.blobDataProcedure
    ),
  });
}

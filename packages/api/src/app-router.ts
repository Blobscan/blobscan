import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";

import { addressRouter } from "./routers/address";
import type { BlobRouterConfig } from "./routers/blob";
import { createBlobRouter } from "./routers/blob";
import { blockRouter } from "./routers/block";
import { blockchainSyncStateRouter } from "./routers/blockchain-sync-state";
import { ethPriceRouter } from "./routers/eth-price";
import { healthcheck } from "./routers/healthcheck";
import { indexerRouter } from "./routers/indexer";
import { loggingRouter } from "./routers/logging";
import { rankingsRouter } from "./routers/rankings";
import { search } from "./routers/search";
import { stateRouter } from "./routers/state";
import { statsRouter } from "./routers/stats";
import { transactionRouter } from "./routers/tx";
import { t } from "./trpc-client";

export type AppRouterConfig = {
  blobRouter: BlobRouterConfig;
};

export function createAppRouter(config?: AppRouterConfig) {
  return t.router({
    healthcheck,
    search,
    address: addressRouter,
    blob: createBlobRouter(config?.blobRouter),
    block: blockRouter,
    loggingRouter,
    syncState: blockchainSyncStateRouter,
    ethPrice: ethPriceRouter,
    indexer: indexerRouter,
    rankings: rankingsRouter,
    stats: statsRouter,
    state: stateRouter,
    tx: transactionRouter,
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

export type AppRouterInputs = inferRouterInputs<AppRouter>;

/**
 * Inference helpers for output types
 * @example type HelloOutput = RouterOutputs['example']['hello']
 **/
export type AppRouterOutputs = inferRouterOutputs<AppRouter>;

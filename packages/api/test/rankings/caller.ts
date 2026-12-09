import { rankingsRouter } from "../../src/routers/rankings";
import { t } from "../../src/trpc-client";

export const createRankingsCaller = t.createCallerFactory(rankingsRouter);

export type RankingsCaller = ReturnType<typeof createRankingsCaller>;

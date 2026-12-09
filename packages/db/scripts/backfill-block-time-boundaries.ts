import { PrismaClient } from "@prisma/client";
import { parseArgs } from "node:util";

import { getChain } from "@blobscan/chains";

import { backfillBlockTimeBoundaries } from "./block-time-boundaries";
import { createRpc } from "./transaction-rpc";

async function main() {
  const { values } = parseArgs({
    options: {
      "rpc-url": { type: "string" },
      network: { type: "string" },
      from: { type: "string" },
      to: { type: "string" },
      concurrency: { type: "string", default: "4" },
      "dry-run": { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
  });

  if (values.help) {
    console.log(`Backfill the block time boundaries of the blocks that Blobscan indexed
before the indexer sent them. The blob space metrics need them.

pnpm --filter @blobscan/db backfill:block-time-boundaries --network <name> --rpc-url <url>

Options:
  --network <name>     Network name or chain id (or NETWORK_NAME, CHAIN_ID)
  --rpc-url <url>      HTTP RPC URL of an execution node (or EXECUTION_RPC_URL)
  --from <time>        First boundary time, ISO 8601 (default: the hour of the oldest block)
  --to <time>          Last boundary time, ISO 8601 (default: the last full hour
                       that ended at least 1 hour ago)
  --concurrency <n>    Parallel searches (default: 4)
  --dry-run            Find the blocks without database writes

Requires DATABASE_URL. Boundaries that are already stored are not changed.
Run the command again to resume. Aggregate the metrics again afterwards.`);

    return;
  }

  const rpcUrl = values["rpc-url"] ?? process.env.EXECUTION_RPC_URL;

  if (!rpcUrl) throw new Error("Set --rpc-url or EXECUTION_RPC_URL");
  if (!/^https?:$/.test(new URL(rpcUrl).protocol))
    throw new Error("Use an HTTP RPC URL");

  const network =
    values.network ?? process.env.NETWORK_NAME ?? process.env.CHAIN_ID;

  if (!network) throw new Error("Set --network, NETWORK_NAME or CHAIN_ID");

  const chain = getChain(network);
  const parseTime = (value: string | undefined) => {
    if (value === undefined) return undefined;

    const time = Date.parse(value);

    if (Number.isNaN(time)) throw new Error("Times must be ISO 8601");

    return Math.floor(time / 1000);
  };
  const concurrency = Number(values.concurrency);

  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 32)
    throw new Error("Concurrency must be between 1 and 32");

  await backfillBlockTimeBoundaries({
    prisma: new PrismaClient(),
    rpc: createRpc(rpcUrl),
    secondsPerBlock: chain.secondsPerSlot,
    forkActivationTimes: chain.forks.map(
      ({ activationDate }) => activationDate.getTime() / 1000
    ),
    from: parseTime(values.from),
    to: parseTime(values.to),
    concurrency,
    dryRun: values["dry-run"],
  });
}

main().catch((error: unknown) => {
  // Do not print the RPC URL. It can contain credentials.
  console.error(
    `Backfill failed: ${
      error instanceof Error ? error.message : "unknown error"
    }. Check the options, RPC access and database connection.`
  );
  process.exitCode = 1;
});

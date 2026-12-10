import { Prisma } from "@prisma/client";
import { Histogram } from "prom-client";

import { promRegister } from "@blobscan/open-telemetry";

const QUERY_DURATION_METRIC = "blobscan_db_query_duration_seconds";

// The time of a query includes the wait for a connection of the pool, so a
// pool that is too small shows as slow queries.
function getQueryDurationHistogram(): Histogram<
  "model" | "operation" | "outcome"
> {
  // getPrisma() can run more than once in a process (for example, in the
  // tests), and the registry rejects a second metric with the same name.
  const existing = promRegister.getSingleMetric(QUERY_DURATION_METRIC);

  if (existing) {
    return existing as Histogram<"model" | "operation" | "outcome">;
  }

  return new Histogram({
    name: QUERY_DURATION_METRIC,
    help: "Duration of the Prisma Client queries, including the wait for a connection",
    labelNames: ["model", "operation", "outcome"],
    buckets: [
      0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30,
    ],
    registers: [promRegister],
  });
}

/**
 * Records the duration of every query of the client. It replaces the
 * `prisma_client_queries_*` metrics of the `metrics` preview feature, which
 * Prisma 7 removes. The count of the histogram is the number of queries.
 */
export const queryMetricsExtension = Prisma.defineExtension((prisma) => {
  const histogram = getQueryDurationHistogram();

  return prisma.$extends({
    name: "Query Metrics",
    query: {
      async $allOperations({ model, operation, args, query }) {
        // Raw queries ($queryRaw, $executeRaw) have no model.
        const endTimer = histogram.startTimer({
          model: model ?? "raw",
          operation,
        });

        try {
          const result = await query(args);

          endTimer({ outcome: "success" });

          return result;
        } catch (err) {
          endTimer({ outcome: "error" });

          throw err;
        }
      },
    },
  });
});

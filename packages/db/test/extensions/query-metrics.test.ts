import type { Histogram } from "prom-client";
import { describe, expect, it } from "vitest";

import { promRegister } from "@blobscan/open-telemetry";

import { getPrisma } from "../../prisma";

async function getQueryCount(labels: Record<string, string>) {
  const histogram = promRegister.getSingleMetric(
    "blobscan_db_query_duration_seconds"
  ) as Histogram<string>;
  const { values } = await histogram.get();

  return (
    values.find(
      (value) =>
        value.metricName === "blobscan_db_query_duration_seconds_count" &&
        Object.entries(labels).every(
          ([name, labelValue]) => value.labels[name] === labelValue
        )
    )?.value ?? 0
  );
}

describe("Query Metrics Extension", () => {
  const prisma = getPrisma();

  describe("when a model query succeeds", () => {
    it("should count it with its model and operation", async () => {
      const labels = {
        model: "Block",
        operation: "findMany",
        outcome: "success",
      };
      const before = await getQueryCount(labels);

      await prisma.block.findMany();

      expect(await getQueryCount(labels)).toBe(before + 1);
    });
  });

  describe("when a raw query runs", () => {
    it("should count it with the raw model", async () => {
      const labels = {
        model: "raw",
        operation: "$queryRaw",
        outcome: "success",
      };
      const before = await getQueryCount(labels);

      await prisma.$queryRaw`SELECT 1`;

      expect(await getQueryCount(labels)).toBe(before + 1);
    });
  });

  describe("when a query fails", () => {
    it("should count it as an error", async () => {
      const labels = {
        model: "Block",
        operation: "findUniqueOrThrow",
        outcome: "error",
      };
      const before = await getQueryCount(labels);

      await expect(
        prisma.block.findUniqueOrThrow({ where: { hash: "0xmissing" } })
      ).rejects.toThrow();

      expect(await getQueryCount(labels)).toBe(before + 1);
    });
  });
});

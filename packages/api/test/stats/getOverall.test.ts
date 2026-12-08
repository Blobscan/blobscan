import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { omitDBTimestampFields } from "@blobscan/test";

import type { TRPCContext } from "../../src";
import { createTestContext } from "../helpers";
import {
  aggregateMetrics,
  setExecutionFeeData,
  TX_EXECUTION_BASE_FEE,
  TX_PRIORITY_FEE,
} from "../metrics";
import { createStatsCaller } from "./caller";
import type { StatsCaller } from "./caller";

describe("getOverall", () => {
  let caller: StatsCaller;
  let ctx: TRPCContext;

  beforeAll(async () => {
    ctx = await createTestContext();

    caller = createStatsCaller(ctx);
  });

  beforeEach(async () => {
    await aggregateMetrics(ctx.prisma);
  });

  it("should return the correct overall stats", async () => {
    const overallStats = await caller
      .getOverall()
      .then((res) => res.data.map((s) => omitDBTimestampFields(s)));

    expect(overallStats).toMatchInlineSnapshot(`
      [
        {
          "dimension": {
            "name": "other",
            "type": "category",
          },
          "metrics": {
            "avgBlobAsCalldataFee": 10233.33333333333,
            "avgBlobAsCalldataMaxFee": 102333.3333333333,
            "avgBlobBaseFee": 4776846.222222222,
            "avgBlobGasPrice": null,
            "avgBlobMaxFee": 21990968.88888889,
            "avgBlobUsageSize": 691.4666666666667,
            "avgEthPrice": null,
            "avgMaxBlobGasFee": 101.1111111111111,
            "blobSpaceTargetUtilization": null,
            "blobSpaceUtilization": null,
            "maxBlobGasPrice": null,
            "maxBlobGasPriceAt": null,
            "maxEthPrice": null,
            "maxEthPriceAt": null,
            "minBlobGasPrice": null,
            "minBlobGasPriceAt": null,
            "minEthPrice": null,
            "minEthPriceAt": null,
            "totalActiveAddresses": null,
            "totalActiveReceivers": null,
            "totalActiveRollups": null,
            "totalActiveSenders": 4,
            "totalAddresses": null,
            "totalBlobAsCalldataFee": 92100n,
            "totalBlobAsCalldataFeeUsd": null,
            "totalBlobAsCalldataGasUsed": 9100n,
            "totalBlobAsCalldataMaxFee": 921000n,
            "totalBlobBaseFee": 42991616n,
            "totalBlobBaseFeeUsd": null,
            "totalBlobGasLimit": null,
            "totalBlobGasPrice": null,
            "totalBlobGasTarget": null,
            "totalBlobGasUsed": 1966080n,
            "totalBlobMaxFee": 197918720n,
            "totalBlobMaxFeeUsd": null,
            "totalBlobSize": 16900n,
            "totalBlobUsageSize": 10372n,
            "totalBlobs": 15,
            "totalBlobsUsage0To25": 5,
            "totalBlobsUsage25To50": 0,
            "totalBlobsUsage50To75": 0,
            "totalBlobsUsage75To100": 10,
            "totalBlocks": null,
            "totalChainBlocks": null,
            "totalChurnedAddresses": null,
            "totalChurnedReceivers": null,
            "totalChurnedSenders": null,
            "totalEthPrice": null,
            "totalEthPriceCount": null,
            "totalExecutionBaseFee": null,
            "totalExecutionBaseFeeUsd": null,
            "totalMaxBlobGasFee": 910n,
            "totalNewAddresses": 4,
            "totalPriorityFee": null,
            "totalPriorityFeeUsd": null,
            "totalReceivers": null,
            "totalSenders": null,
            "totalTransactions": 9,
            "totalUniqueBlobs": 4,
            "totalUniqueReceivers": null,
            "totalUniqueSenders": 4,
            "totalUsdPricedTransactions": 0,
          },
        },
        {
          "dimension": {
            "name": "rollup",
            "type": "category",
          },
          "metrics": {
            "avgBlobAsCalldataFee": 10628.57142857143,
            "avgBlobAsCalldataMaxFee": 106285.7142857143,
            "avgBlobBaseFee": 5654820.571428572,
            "avgBlobGasPrice": null,
            "avgBlobMaxFee": 26963382.85714286,
            "avgBlobUsageSize": 785.7142857142857,
            "avgEthPrice": null,
            "avgMaxBlobGasFee": 102.8571428571429,
            "blobSpaceTargetUtilization": null,
            "blobSpaceUtilization": null,
            "maxBlobGasPrice": null,
            "maxBlobGasPriceAt": null,
            "maxEthPrice": null,
            "maxEthPriceAt": null,
            "minBlobGasPrice": null,
            "minBlobGasPriceAt": null,
            "minEthPrice": null,
            "minEthPriceAt": null,
            "totalActiveAddresses": null,
            "totalActiveReceivers": null,
            "totalActiveRollups": null,
            "totalActiveSenders": 3,
            "totalAddresses": null,
            "totalBlobAsCalldataFee": 74400n,
            "totalBlobAsCalldataFeeUsd": null,
            "totalBlobAsCalldataGasUsed": 7200n,
            "totalBlobAsCalldataMaxFee": 744000n,
            "totalBlobBaseFee": 39583744n,
            "totalBlobBaseFeeUsd": null,
            "totalBlobGasLimit": null,
            "totalBlobGasPrice": null,
            "totalBlobGasTarget": null,
            "totalBlobGasUsed": 1835008n,
            "totalBlobMaxFee": 188743680n,
            "totalBlobMaxFeeUsd": null,
            "totalBlobSize": 405716n,
            "totalBlobUsageSize": 11000n,
            "totalBlobs": 14,
            "totalBlobsUsage0To25": 4,
            "totalBlobsUsage25To50": 0,
            "totalBlobsUsage50To75": 0,
            "totalBlobsUsage75To100": 10,
            "totalBlocks": null,
            "totalChainBlocks": null,
            "totalChurnedAddresses": null,
            "totalChurnedReceivers": null,
            "totalChurnedSenders": null,
            "totalEthPrice": null,
            "totalEthPriceCount": null,
            "totalExecutionBaseFee": null,
            "totalExecutionBaseFeeUsd": null,
            "totalMaxBlobGasFee": 720n,
            "totalNewAddresses": 3,
            "totalPriorityFee": null,
            "totalPriorityFeeUsd": null,
            "totalReceivers": null,
            "totalSenders": null,
            "totalTransactions": 7,
            "totalUniqueBlobs": 7,
            "totalUniqueReceivers": null,
            "totalUniqueSenders": 3,
            "totalUsdPricedTransactions": 0,
          },
        },
        {
          "dimension": {
            "name": "arbitrum",
            "type": "rollup",
          },
          "metrics": {
            "avgBlobAsCalldataFee": 10000,
            "avgBlobAsCalldataMaxFee": 100000,
            "avgBlobBaseFee": 2883584,
            "avgBlobGasPrice": null,
            "avgBlobMaxFee": 13107200,
            "avgBlobUsageSize": 1000,
            "avgEthPrice": null,
            "avgMaxBlobGasFee": 100,
            "blobSpaceTargetUtilization": null,
            "blobSpaceUtilization": null,
            "maxBlobGasPrice": null,
            "maxBlobGasPriceAt": null,
            "maxEthPrice": null,
            "maxEthPriceAt": null,
            "minBlobGasPrice": null,
            "minBlobGasPriceAt": null,
            "minEthPrice": null,
            "minEthPriceAt": null,
            "totalActiveAddresses": null,
            "totalActiveReceivers": null,
            "totalActiveRollups": null,
            "totalActiveSenders": 1,
            "totalAddresses": null,
            "totalBlobAsCalldataFee": 10000n,
            "totalBlobAsCalldataFeeUsd": null,
            "totalBlobAsCalldataGasUsed": 1000n,
            "totalBlobAsCalldataMaxFee": 100000n,
            "totalBlobBaseFee": 2883584n,
            "totalBlobBaseFeeUsd": null,
            "totalBlobGasLimit": null,
            "totalBlobGasPrice": null,
            "totalBlobGasTarget": null,
            "totalBlobGasUsed": 131072n,
            "totalBlobMaxFee": 13107200n,
            "totalBlobMaxFeeUsd": null,
            "totalBlobSize": 1100n,
            "totalBlobUsageSize": 1000n,
            "totalBlobs": 1,
            "totalBlobsUsage0To25": 0,
            "totalBlobsUsage25To50": 0,
            "totalBlobsUsage50To75": 0,
            "totalBlobsUsage75To100": 1,
            "totalBlocks": null,
            "totalChainBlocks": null,
            "totalChurnedAddresses": null,
            "totalChurnedReceivers": null,
            "totalChurnedSenders": null,
            "totalEthPrice": null,
            "totalEthPriceCount": null,
            "totalExecutionBaseFee": null,
            "totalExecutionBaseFeeUsd": null,
            "totalMaxBlobGasFee": 100n,
            "totalNewAddresses": 1,
            "totalPriorityFee": null,
            "totalPriorityFeeUsd": null,
            "totalReceivers": null,
            "totalSenders": null,
            "totalTransactions": 1,
            "totalUniqueBlobs": 0,
            "totalUniqueReceivers": null,
            "totalUniqueSenders": 1,
            "totalUsdPricedTransactions": 0,
          },
        },
        {
          "dimension": {
            "name": "base",
            "type": "rollup",
          },
          "metrics": {
            "avgBlobAsCalldataFee": 10000,
            "avgBlobAsCalldataMaxFee": 100000,
            "avgBlobBaseFee": 5767168,
            "avgBlobGasPrice": null,
            "avgBlobMaxFee": 26214400,
            "avgBlobUsageSize": 25,
            "avgEthPrice": null,
            "avgMaxBlobGasFee": 100,
            "blobSpaceTargetUtilization": null,
            "blobSpaceUtilization": null,
            "maxBlobGasPrice": null,
            "maxBlobGasPriceAt": null,
            "maxEthPrice": null,
            "maxEthPriceAt": null,
            "minBlobGasPrice": null,
            "minBlobGasPriceAt": null,
            "minEthPrice": null,
            "minEthPriceAt": null,
            "totalActiveAddresses": null,
            "totalActiveReceivers": null,
            "totalActiveRollups": null,
            "totalActiveSenders": 1,
            "totalAddresses": null,
            "totalBlobAsCalldataFee": 20000n,
            "totalBlobAsCalldataFeeUsd": null,
            "totalBlobAsCalldataGasUsed": 2000n,
            "totalBlobAsCalldataMaxFee": 200000n,
            "totalBlobBaseFee": 11534336n,
            "totalBlobBaseFeeUsd": null,
            "totalBlobGasLimit": null,
            "totalBlobGasPrice": null,
            "totalBlobGasTarget": null,
            "totalBlobGasUsed": 524288n,
            "totalBlobMaxFee": 52428800n,
            "totalBlobMaxFeeUsd": null,
            "totalBlobSize": 394616n,
            "totalBlobUsageSize": 100n,
            "totalBlobs": 4,
            "totalBlobsUsage0To25": 4,
            "totalBlobsUsage25To50": 0,
            "totalBlobsUsage50To75": 0,
            "totalBlobsUsage75To100": 0,
            "totalBlocks": null,
            "totalChainBlocks": null,
            "totalChurnedAddresses": null,
            "totalChurnedReceivers": null,
            "totalChurnedSenders": null,
            "totalEthPrice": null,
            "totalEthPriceCount": null,
            "totalExecutionBaseFee": null,
            "totalExecutionBaseFeeUsd": null,
            "totalMaxBlobGasFee": 200n,
            "totalNewAddresses": 1,
            "totalPriorityFee": null,
            "totalPriorityFeeUsd": null,
            "totalReceivers": null,
            "totalSenders": null,
            "totalTransactions": 2,
            "totalUniqueBlobs": 4,
            "totalUniqueReceivers": null,
            "totalUniqueSenders": 1,
            "totalUsdPricedTransactions": 0,
          },
        },
        {
          "dimension": {
            "name": "optimism",
            "type": "rollup",
          },
          "metrics": {
            "avgBlobAsCalldataFee": 11100,
            "avgBlobAsCalldataMaxFee": 111000,
            "avgBlobBaseFee": 6291456,
            "avgBlobGasPrice": null,
            "avgBlobMaxFee": 30801920,
            "avgBlobUsageSize": 1100,
            "avgEthPrice": null,
            "avgMaxBlobGasFee": 105,
            "blobSpaceTargetUtilization": null,
            "blobSpaceUtilization": null,
            "maxBlobGasPrice": null,
            "maxBlobGasPriceAt": null,
            "maxEthPrice": null,
            "maxEthPriceAt": null,
            "minBlobGasPrice": null,
            "minBlobGasPriceAt": null,
            "minEthPrice": null,
            "minEthPriceAt": null,
            "totalActiveAddresses": null,
            "totalActiveReceivers": null,
            "totalActiveRollups": null,
            "totalActiveSenders": 1,
            "totalAddresses": null,
            "totalBlobAsCalldataFee": 44400n,
            "totalBlobAsCalldataFeeUsd": null,
            "totalBlobAsCalldataGasUsed": 4200n,
            "totalBlobAsCalldataMaxFee": 444000n,
            "totalBlobBaseFee": 25165824n,
            "totalBlobBaseFeeUsd": null,
            "totalBlobGasLimit": null,
            "totalBlobGasPrice": null,
            "totalBlobGasTarget": null,
            "totalBlobGasUsed": 1179648n,
            "totalBlobMaxFee": 123207680n,
            "totalBlobMaxFeeUsd": null,
            "totalBlobSize": 10000n,
            "totalBlobUsageSize": 9900n,
            "totalBlobs": 9,
            "totalBlobsUsage0To25": 0,
            "totalBlobsUsage25To50": 0,
            "totalBlobsUsage50To75": 0,
            "totalBlobsUsage75To100": 9,
            "totalBlocks": null,
            "totalChainBlocks": null,
            "totalChurnedAddresses": null,
            "totalChurnedReceivers": null,
            "totalChurnedSenders": null,
            "totalEthPrice": null,
            "totalEthPriceCount": null,
            "totalExecutionBaseFee": null,
            "totalExecutionBaseFeeUsd": null,
            "totalMaxBlobGasFee": 420n,
            "totalNewAddresses": 1,
            "totalPriorityFee": null,
            "totalPriorityFeeUsd": null,
            "totalReceivers": null,
            "totalSenders": null,
            "totalTransactions": 4,
            "totalUniqueBlobs": 3,
            "totalUniqueReceivers": null,
            "totalUniqueSenders": 1,
            "totalUsdPricedTransactions": 0,
          },
        },
        {
          "dimension": {
            "type": "global",
          },
          "metrics": {
            "avgBlobAsCalldataFee": 10406.25,
            "avgBlobAsCalldataMaxFee": 104062.5,
            "avgBlobBaseFee": 5160960,
            "avgBlobGasPrice": 21.75,
            "avgBlobMaxFee": 24166400,
            "avgBlobUsageSize": 736.9655172413793,
            "avgEthPrice": null,
            "avgMaxBlobGasFee": 101.875,
            "blobSpaceTargetUtilization": 1.208333333333333,
            "blobSpaceUtilization": 0.6041666666666666,
            "maxBlobGasPrice": 22n,
            "maxBlobGasPriceAt": 2022-10-16T12:00:00.000Z,
            "maxEthPrice": null,
            "maxEthPriceAt": null,
            "minBlobGasPrice": 20n,
            "minBlobGasPriceAt": 2023-08-28T10:00:00.000Z,
            "minEthPrice": null,
            "minEthPriceAt": null,
            "totalActiveAddresses": 9,
            "totalActiveReceivers": 4,
            "totalActiveRollups": 3,
            "totalActiveSenders": 7,
            "totalAddresses": 9,
            "totalBlobAsCalldataFee": 166500n,
            "totalBlobAsCalldataFeeUsd": null,
            "totalBlobAsCalldataGasUsed": 16300n,
            "totalBlobAsCalldataMaxFee": 1665000n,
            "totalBlobBaseFee": 82575360n,
            "totalBlobBaseFeeUsd": null,
            "totalBlobGasLimit": 6291456n,
            "totalBlobGasPrice": 174n,
            "totalBlobGasTarget": 3145728n,
            "totalBlobGasUsed": 3801088n,
            "totalBlobMaxFee": 386662400n,
            "totalBlobMaxFeeUsd": null,
            "totalBlobSize": 422616n,
            "totalBlobUsageSize": 21372n,
            "totalBlobs": 29,
            "totalBlobsUsage0To25": 9,
            "totalBlobsUsage25To50": 0,
            "totalBlobsUsage50To75": 0,
            "totalBlobsUsage75To100": 20,
            "totalBlocks": 8,
            "totalChainBlocks": 8,
            "totalChurnedAddresses": null,
            "totalChurnedReceivers": null,
            "totalChurnedSenders": null,
            "totalEthPrice": null,
            "totalEthPriceCount": null,
            "totalExecutionBaseFee": null,
            "totalExecutionBaseFeeUsd": null,
            "totalMaxBlobGasFee": 1630n,
            "totalNewAddresses": 9,
            "totalPriorityFee": null,
            "totalPriorityFeeUsd": null,
            "totalReceivers": 4,
            "totalSenders": 7,
            "totalTransactions": 16,
            "totalUniqueBlobs": 9,
            "totalUniqueReceivers": 4,
            "totalUniqueSenders": 7,
            "totalUsdPricedTransactions": 0,
          },
        },
      ]
    `);
  });

  describe("when getting the execution fees", () => {
    beforeEach(async () => {
      await setExecutionFeeData(ctx.prisma);
    });

    describe("when all the transactions have execution fee data", () => {
      it("should return the execution fee totals of each dimension", async () => {
        await aggregateMetrics(ctx.prisma);

        const { data } = await caller.getOverall();

        expect(data.length).toBeGreaterThan(0);

        for (const { metrics } of data) {
          const totalTransactions = BigInt(metrics.totalTransactions ?? 0);

          expect(metrics.totalExecutionBaseFee).toBe(
            totalTransactions * TX_EXECUTION_BASE_FEE
          );
          expect(metrics.totalPriorityFee).toBe(
            totalTransactions * TX_PRIORITY_FEE
          );
        }
      });

      it("should return the USD execution fees of each dimension", async () => {
        const ETH_PRICE = 2000;
        const blocks = await ctx.prisma.block.findMany({
          select: { timestamp: true },
        });
        const minutes = new Set(
          blocks.map(({ timestamp }) => {
            const minute = new Date(timestamp);

            minute.setUTCSeconds(0, 0);

            return minute.toISOString();
          })
        );

        await ctx.prisma.ethUsdPrice.createMany({
          data: [...minutes].map((timestamp) => ({
            price: ETH_PRICE,
            timestamp,
          })),
          skipDuplicates: true,
        });
        await aggregateMetrics(ctx.prisma);

        const { data } = await caller.getOverall();
        const toUsd = (wei?: bigint | null) =>
          Number(wei ?? 0) * ETH_PRICE * 1e-18;

        expect(data.length).toBeGreaterThan(0);

        for (const { metrics } of data) {
          const expectedBaseFeeUsd = toUsd(metrics.totalExecutionBaseFee);
          const expectedPriorityFeeUsd = toUsd(metrics.totalPriorityFee);

          expect(metrics.totalExecutionBaseFeeUsd).not.toBeNull();
          expect(metrics.totalPriorityFeeUsd).not.toBeNull();
          expect(metrics.totalExecutionBaseFeeUsd).toBeCloseTo(
            expectedBaseFeeUsd,
            20
          );
          expect(metrics.totalPriorityFeeUsd).toBeCloseTo(
            expectedPriorityFeeUsd,
            20
          );
        }
      });
    });

    describe("when one transaction has no execution fee data", () => {
      beforeEach(async () => {
        const incompleteTx = await ctx.prisma.transaction.findFirstOrThrow({
          where: { from: { rollup: null } },
          orderBy: { hash: "asc" },
        });

        await ctx.prisma.transaction.update({
          where: { hash: incompleteTx.hash },
          data: { gasUsed: null },
        });
        await aggregateMetrics(ctx.prisma);
      });

      it("should return null execution fees for the dimensions of the transaction", async () => {
        const { data } = await caller.getOverall();
        const metricsOf = (type: string, name?: string) =>
          data.find(
            ({ dimension }) =>
              dimension.type === type &&
              (name === undefined ||
                ("name" in dimension && dimension.name === name))
          )?.metrics;

        for (const metrics of [
          metricsOf("global"),
          metricsOf("category", "other"),
        ]) {
          expect(metrics).toMatchObject({
            totalExecutionBaseFee: null,
            totalPriorityFee: null,
            totalExecutionBaseFeeUsd: null,
            totalPriorityFeeUsd: null,
          });
        }
      });

      it("should return the execution fees of the other dimensions", async () => {
        const { data } = await caller.getOverall();
        const rollupCategory = data.find(
          ({ dimension }) =>
            dimension.type === "category" &&
            "name" in dimension &&
            dimension.name === "rollup"
        )?.metrics;

        expect(rollupCategory?.totalExecutionBaseFee).not.toBeNull();
        expect(rollupCategory?.totalPriorityFee).not.toBeNull();
      });
    });
  });

  it("should return the ETH price metrics in the global dimension only", async () => {
    await ctx.prisma.ethUsdPrice.createMany({
      data: [
        { price: 1800.5, timestamp: "2023-08-30T10:00:00Z" },
        { price: 1650.25, timestamp: "2023-08-31T10:00:00Z" },
        { price: 1725, timestamp: "2023-08-31T11:00:00Z" },
      ],
    });
    await aggregateMetrics(ctx.prisma);

    const { data } = await caller.getOverall();
    const globalStats = data.find(
      ({ dimension }) => dimension.type === "global"
    );
    const otherStats = data.filter(
      ({ dimension }) => dimension.type !== "global"
    );

    expect(globalStats?.metrics).toMatchObject({
      avgEthPrice: 1725.25,
      maxEthPrice: 1800.5,
      minEthPrice: 1650.25,
      totalEthPriceCount: 3,
    });

    for (const { metrics } of otherStats) {
      expect(metrics).toMatchObject({
        avgEthPrice: null,
        maxEthPrice: null,
        minEthPrice: null,
        totalEthPriceCount: null,
      });
    }
  });

  describe("when many ETH price rows have the same maximum or minimum price", () => {
    it("should return the earliest time of each maximum and minimum ETH price", async () => {
      // The maximum and the minimum prices occur two times each, on different
      // days.
      await ctx.prisma.ethUsdPrice.createMany({
        data: [
          { price: 1650.25, timestamp: "2023-08-29T08:00:00Z" },
          { price: 1800.5, timestamp: "2023-08-30T10:15:00Z" },
          { price: 1725, timestamp: "2023-08-31T11:00:00Z" },
          { price: 1800.5, timestamp: "2023-08-31T12:00:00Z" },
          { price: 1650.25, timestamp: "2023-08-31T13:00:00Z" },
        ],
      });
      await aggregateMetrics(ctx.prisma);

      const { data } = await caller.getOverall();
      const globalStats = data.find(
        ({ dimension }) => dimension.type === "global"
      );
      const otherStats = data.filter(
        ({ dimension }) => dimension.type !== "global"
      );

      expect(globalStats?.metrics).toMatchObject({
        maxEthPrice: 1800.5,
        maxEthPriceAt: new Date("2023-08-30T10:15:00Z"),
        minEthPrice: 1650.25,
        minEthPriceAt: new Date("2023-08-29T08:00:00Z"),
      });

      for (const { metrics } of otherStats) {
        expect(metrics).toMatchObject({
          maxEthPriceAt: null,
          minEthPriceAt: null,
        });
      }
    });
  });
});

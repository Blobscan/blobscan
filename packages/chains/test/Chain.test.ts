import { describe, expect, it, test } from "vitest";

import { testValidError } from "@blobscan/test";

import { getChain } from "../src";
import { Chain } from "../src/Chain";
import * as chains from "../src/chains";
import * as forks from "../src/forks";
import type { Fork } from "../src/types";

const { gnosis, mainnet } = chains;

describe("Chain", () => {
  const chain = mainnet;

  it("should get a fork", async () => {
    const fork = chain.getFork("dencun");
    const expectedFork: Fork = {
      forkName: "dencun",
      activationSlot: 8_626_176,
      activationDate: new Date("2024-03-13T13:55:35Z"),
      blobParams: forks.dencun,
    };

    expect(fork).toEqual(expectedFork);
  });

  it("should get latest fork", () => {
    let expectedLatestFork = chain.forks[0];

    chain.forks.forEach((f) => {
      if (f.activationSlot >= expectedLatestFork.activationSlot) {
        expectedLatestFork = f;
      }
    });

    expect(chain.latestFork).toEqual(expectedLatestFork);
  });

  describe("when getting active fork given a slot", () => {
    test.each(chain.forks.map((f) => [f.forkName, f]))(
      "should get %s fork",
      (_, expectedFork) => {
        const activeFork = chain.getActiveForkBySlot(
          expectedFork.activationSlot
        );

        expect(activeFork).toEqual(expectedFork);
      }
    );
  });

  describe("when getting active fork given a date", () => {
    test.each(chain.forks.map((f) => [f.forkName, f]))(
      "should get %s fork",
      (_, expectedFork) => {
        const afterForkMs = expectedFork.activationDate.getTime() + 1000;

        const activeForkByDate = chain.getActiveForkByDate(
          new Date(afterForkMs)
        );
        const activeForkByTimestamp = chain.getActiveForkByDate(afterForkMs);

        expect(activeForkByDate, "active fork by date mismatch").toEqual(
          expectedFork
        );
        expect(
          activeForkByTimestamp,
          "active fork by timestamp mismatch"
        ).toEqual(expectedFork);
      }
    );
  });

  describe("when getting the slots per epoch", () => {
    it("should default to 32 slots per epoch", () => {
      expect(mainnet.slotsPerEpoch).toBe(32);
    });

    it("should use the provided slotsPerEpoch value", () => {
      expect(gnosis.slotsPerEpoch).toBe(16);
    });

    it("should accept a custom slotsPerEpoch in the constructor", () => {
      const customChain = new Chain(
        999,
        "custom",
        { number: 0 },
        {
          dencun: {
            activationDate: new Date("2024-01-01T00:00:00Z"),
            activationSlot: 0,
          },
        },
        8
      );

      expect(customChain.slotsPerEpoch).toBe(8);
    });
  });

  describe("when getting the seconds per slot", () => {
    it("should default to 12 seconds per slot", () => {
      expect(mainnet.secondsPerSlot).toBe(12);
    });

    it("should use the value given to the constructor", () => {
      expect(gnosis.secondsPerSlot).toBe(5);
    });
  });

  describe("when getting a slot timestamp", () => {
    it("should return the activation date of the latest fork for its activation slot", () => {
      const { activationSlot, activationDate } = mainnet.latestFork;

      expect(mainnet.getSlotTimestamp(activationSlot)).toEqual(activationDate);
    });

    it("should add the slot duration for each slot after the anchor", () => {
      const { activationSlot, activationDate } = mainnet.latestFork;

      expect(
        mainnet.getSlotTimestamp(activationSlot + 30).getTime() -
          activationDate.getTime()
      ).toBe(30 * 12 * 1000);
    });

    it("should use the chain slot duration", () => {
      const { activationSlot, activationDate } = gnosis.latestFork;

      expect(
        gnosis.getSlotTimestamp(activationSlot + 10).getTime() -
          activationDate.getTime()
      ).toBe(10 * 5 * 1000);
    });
  });

  describe("when comparing the activation params of two forks", () => {
    const forkPairs = Object.values(chains).flatMap((chain) =>
      chain.forks.slice(1).map((next, i) => {
        const prev = chain.forks[i] as Fork;

        return [
          `${chain.name} ${prev.forkName} → ${next.forkName}`,
          prev,
          next,
          chain.secondsPerSlot,
        ] as const;
      })
    );

    test.each(forkPairs)(
      "should have an activation date that matches the activation slot for %s",
      (_, prev, next, secondsPerSlot) => {
        const slotDiff = next.activationSlot - prev.activationSlot;
        const timeDiffMs =
          next.activationDate.getTime() - prev.activationDate.getTime();

        expect(timeDiffMs).toBe(slotDiff * secondsPerSlot * 1000);
      }
    );
  });

  testValidError(
    "should throw an error when instantiating a chain without providing any forks",
    () => {
      new Chain(11, "test", { number: 0 }, {});
    },
    Error
  );
});

describe("blob parameters", () => {
  it.each(["dencun", "pectra"] as const)(
    "should use the Gnosis blob parameters in %s",
    (forkName) => {
      const blobParams = gnosis.getFork(forkName)?.blobParams;

      expect(blobParams).toMatchObject({
        minBlobBaseFee: BigInt(1_000_000_000),
        blobBaseFeeUpdateFraction: BigInt(1_112_826),
        maxBlobsPerBlock: 2,
        targetBlobsPerBlock: 1,
        blobGasLimit: BigInt(262_144),
        targetBlobGasPerBlock: BigInt(131_072),
      });
    }
  );

  it.each(["dencun", "pectra"] as const)(
    "should use the Gnosis blob parameters on Chiado in %s",
    (forkName) => {
      expect(chains.chiado.getFork(forkName)?.blobParams).toEqual(
        gnosis.getFork(forkName)?.blobParams
      );
    }
  );

  it("should keep the fork defaults on a chain without overrides", () => {
    expect(mainnet.getFork("dencun")?.blobParams).toEqual(forks.dencun);
    expect(mainnet.getFork("pectra")?.blobParams).toEqual(forks.pectra);
  });
});

describe("getChain", () => {
  it("should find Chiado by name and by chain id", () => {
    expect(getChain("chiado").id).toBe(10200);
    expect(getChain(10200).name).toBe("chiado");
    expect(getChain("chiado").secondsPerSlot).toBe(5);
    expect(getChain("chiado").slotsPerEpoch).toBe(16);
  });
});

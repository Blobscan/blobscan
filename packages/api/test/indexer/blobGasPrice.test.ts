import { describe, expect, it } from "vitest";

import { chains } from "@blobscan/chains";

import { calculateBlobGasPrice } from "../../src/routers/indexer/indexData.utils";

describe("calculateBlobGasPrice", () => {
  // Blob gas prices of Gnosis receipts (eth_getTransactionReceipt) for blocks
  // with these excess blob gas values, before and after Pectra.
  it.each([
    ["dencun", BigInt(0), BigInt(1_000_000_000)],
    ["dencun", BigInt(655_360), BigInt(1_802_032_272)],
    ["pectra", BigInt(131_072), BigInt(1_124_999_975)],
  ] as const)(
    "should match a Gnosis node in %s with excess blob gas %s",
    (forkName, excessBlobGas, expected) => {
      const params = chains.gnosis.getFork(forkName)!.blobParams;

      expect(calculateBlobGasPrice(excessBlobGas, params)).toBe(expected);
    }
  );

  it("should keep the 1 wei minimum on mainnet", () => {
    const params = chains.mainnet.getFork("dencun")!.blobParams;

    expect(calculateBlobGasPrice(BigInt(0), params)).toBe(BigInt(1));
  });
});

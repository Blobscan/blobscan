import { describe, expect, it } from "vitest";

import { getChainIdByName } from "~/utils/web3";

describe("getChainIdByName", () => {
  it.each([
    ["mainnet", 1],
    ["gnosis", 100],
    ["chiado", 10200],
    ["hoodi", 560048],
    ["sepolia", 11155111],
  ])("should give the chain id of %s", (chainName, chainId) => {
    expect(getChainIdByName(chainName)).toBe(chainId);
  });

  it("should give nothing for an unknown chain", () => {
    expect(getChainIdByName("unknown")).toBeUndefined();
  });
});

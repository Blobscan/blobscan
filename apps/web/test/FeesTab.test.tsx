import { describe, expect, it } from "vitest";

import { getFeesCards } from "~/components/Tabs/StatsTabs/FeesTab";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";

const PROPS: StatsSectionProps = {
  metrics: {
    totalBlobBaseFee: BigInt(100),
    totalBlobAsCalldataFee: BigInt(250),
    totalBlobBaseFeeUsd: 10,
    totalBlobAsCalldataFeeUsd: 25,
    avgBlobGasPrice: 3,
  },
  isCategorizedLoading: false,
  isGlobalLoading: false,
  isFiltered: false,
};

function card(props: StatsSectionProps, name: string) {
  return getFeesCards(props).find((c) => c.name === name);
}

describe("getFeesCards", () => {
  describe("when the network has an ETH price", () => {
    it("should show the fees in USD", () => {
      const props = { ...PROPS, isMainnet: true };

      expect(card(props, "Total Blob Fees")?.metric?.primary).toEqual({
        value: 10,
        type: "fiat",
      });
      expect(card(props, "Total Tx Fees Saved")?.metric?.primary.value).toBe(
        15
      );
    });
  });

  describe("when the network has no ETH price", () => {
    it("should show the fees in ether", () => {
      const props = { ...PROPS, isMainnet: false };

      expect(card(props, "Total Blob Fees")?.metric?.primary).toEqual({
        value: BigInt(100),
        type: "ethereum",
      });
      expect(card(props, "Total Tx Fees Saved")?.metric?.primary.value).toBe(
        BigInt(150)
      );
    });
  });

  describe("when a filter is set", () => {
    it("should mark only the blob gas price cards as network-wide", () => {
      const marked = getFeesCards({ ...PROPS, isFiltered: true })
        .filter((c) => c.badge)
        .map((c) => c.name);

      expect(marked).toEqual([
        "Max. Blob Gas Price",
        "Avg. Blob Gas Price",
      ]);
    });
  });

  describe("when the tab shows the blob gas price cards", () => {
    it("should not show a min. blob gas price card", () => {
      expect(card(PROPS, "Min. Blob Gas Price")).toBeUndefined();
    });
  });

  describe("when no filter is set", () => {
    it("should not mark a card", () => {
      expect(getFeesCards(PROPS).some((c) => c.badge)).toBe(false);
    });
  });
});

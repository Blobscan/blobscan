// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { FeesTab } from "~/components/Tabs/StatsTabs/FeesTab";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";

const { shown } = vi.hoisted(() => ({
  shown: { cards: [] as MetricCardProps[] },
}));

// The test reads the props that the tab gives to each card. ECharts does not
// draw in happy-dom, so the charts show nothing.
vi.mock("~/components/Cards/MetricCard", () => ({
  MetricCard: (props: MetricCardProps) => {
    shown.cards.push(props);

    return null;
  },
}));
vi.mock("~/components/TimeseriesCharts/FeeUnitChart", () => ({
  FeeUnitChart: () => null,
}));

const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: {
    totalBlobBaseFee: BigInt(100),
    totalBlobAsCalldataFee: BigInt(250),
    totalBlobBaseFeeUsd: 10,
    totalBlobAsCalldataFeeUsd: 25,
  },
  categorized: { isLoading: false },
  global: { isLoading: false },
  isFiltered: false,
};

function renderCards(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<FeesTab {...PROPS} {...props} />));

  return shown.cards;
}

function card(cards: MetricCardProps[], name: string) {
  return cards.find((c) => c.name === name);
}

beforeEach(() => {
  shown.cards = [];
});

describe("FeesTab", () => {
  describe("when the tab shows its cards", () => {
    it("should not show the blob gas price cards, which are in the Gas tab", () => {
      const names = renderCards().map((c) => c.name);

      expect(names).not.toContain("Max. Blob Gas Price");
      expect(names).not.toContain("Avg. Blob Gas Price");
    });
  });

  describe("when the network has an ETH price", () => {
    it("should show the fees in USD", () => {
      const cards = renderCards({ hasEthPrice: true });

      expect(card(cards, "Total Blob Fees")?.metric?.primary).toEqual({
        value: 10,
        type: "fiat",
      });
      expect(card(cards, "Total Tx Fees Saved")?.metric?.primary.value).toBe(
        15
      );
    });
  });

  describe("when the network has no ETH price", () => {
    it("should show the fees in ether", () => {
      const cards = renderCards({ hasEthPrice: false });

      expect(card(cards, "Total Blob Fees")?.metric?.primary).toEqual({
        value: BigInt(100),
        type: "ethereum",
      });
      expect(card(cards, "Total Tx Fees Saved")?.metric?.primary.value).toBe(
        BigInt(150)
      );
    });
  });

  describe("when it is not known if the network has an ETH price", () => {
    it("should show the fees as loading", () => {
      const cards = renderCards({ hasEthPrice: undefined });

      expect(
        card(cards, "Total Blob Fees")?.metric?.primary.value
      ).toBeUndefined();
    });
  });

  describe("when no filter is set", () => {
    it("should not mark a card", () => {
      expect(renderCards().some((c) => c.badge)).toBe(false);
    });
  });
});

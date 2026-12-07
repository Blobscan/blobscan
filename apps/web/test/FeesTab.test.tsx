// @vitest-environment happy-dom
import type { ReactElement } from "react";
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

// The USD amount under the value of a card.
function usd(metricCard?: MetricCardProps) {
  return (metricCard?.secondaryValue as ReactElement<{ amount: number }>)?.props
    .amount;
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
    it("should show the fees in ether", () => {
      const cards = renderCards({ hasEthPrice: true });

      expect(card(cards, "Total Blob Fees")?.metric?.primary).toEqual({
        value: BigInt(100),
        type: "ethereum",
      });
      expect(card(cards, "Total Tx Fees Saved")?.metric?.primary.value).toBe(
        BigInt(150)
      );
    });

    it("should show the fees in USD under the ether amounts", () => {
      const cards = renderCards({ hasEthPrice: true });

      expect(usd(card(cards, "Total Blob Fees"))).toBe(10);
      expect(usd(card(cards, "Total Tx Fees Saved"))).toBe(15);
    });
  });

  describe("when the network has no ETH price", () => {
    it("should show the fees in ether only", () => {
      const cards = renderCards({ hasEthPrice: false });

      expect(card(cards, "Total Blob Fees")?.metric?.primary.value).toBe(
        BigInt(100)
      );
      expect(card(cards, "Total Blob Fees")?.secondaryValue).toBeUndefined();
      expect(card(cards, "Total Blob Fees")?.isSecondaryValueLoading).toBe(
        false
      );
    });
  });

  describe("when it is not known if the network has an ETH price", () => {
    it("should show the USD amounts as loading", () => {
      const cards = renderCards({ hasEthPrice: undefined });

      expect(card(cards, "Total Blob Fees")?.isSecondaryValueLoading).toBe(
        true
      );
    });
  });

  describe("when the stats load", () => {
    it("should show the USD amounts as loading", () => {
      const cards = renderCards({ hasEthPrice: true, metrics: undefined });

      expect(card(cards, "Total Blob Fees")?.isSecondaryValueLoading).toBe(
        true
      );
    });
  });

  describe("when the metrics have the execution fees", () => {
    it("should show the total fees and the burned fees", () => {
      const cards = renderCards({
        hasEthPrice: false,
        metrics: {
          ...PROPS.metrics,
          totalExecutionBaseFee: BigInt(60),
          totalPriorityFee: BigInt(20),
        },
      });

      expect(card(cards, "Total Fees")?.metric?.primary.value).toBe(
        BigInt(180)
      );
      expect(card(cards, "ETH Burned")?.metric?.primary.value).toBe(
        BigInt(160)
      );
    });
  });

  describe("when the execution fees are not known", () => {
    it("should show the total fees as not available", () => {
      const cards = renderCards({ hasEthPrice: false });

      expect(card(cards, "Total Fees")?.metric?.primary.value).toBeNull();
    });
  });

  describe("when the tab is on the overview", () => {
    it("should not show a bar under the average fee per transaction", () => {
      expect(card(renderCards(), "Avg. Fee per Tx")?.footer).toBeUndefined();
    });

    it("should not show a bar under the average maximum blob gas fee", () => {
      expect(
        card(renderCards(), "Avg. Max Blob Gas Fee")?.footer
      ).toBeUndefined();
    });
  });

  describe("when the tab shows the wasted blob fees", () => {
    it("should show a bar that compares them with the blob fees", () => {
      expect(card(renderCards(), "Wasted Blob Fees")?.footer).toBeTruthy();
    });
  });

  describe("when the tab is on a detail page", () => {
    it("should show a bar under the average fee per transaction", () => {
      expect(
        card(renderCards({ variant: "detail" }), "Avg. Fee per Tx")?.footer
      ).toBeTruthy();
    });

    it("should show a bar under the average maximum blob gas fee", () => {
      expect(
        card(renderCards({ variant: "detail" }), "Avg. Max Blob Gas Fee")
          ?.footer
      ).toBeTruthy();
    });
  });

  describe("when no filter is set", () => {
    it("should not mark a card", () => {
      expect(renderCards().some((c) => c.badge)).toBe(false);
    });
  });
});

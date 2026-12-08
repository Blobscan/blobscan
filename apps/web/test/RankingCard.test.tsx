// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";

import { RankingCard } from "~/components/Rankings/RankingCard";
import type { RankingCardProps } from "~/components/Rankings/RankingCard";
import { rankingItem } from "./helpers/ranking-fixtures";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

// The rollup icons are SVG files that the tests cannot load.
vi.mock("@blobscan/rollups/icons", () => ({
  rollupIcons: new Proxy({}, { get: () => () => null }),
}));

const ITEMS = [
  rankingItem({
    rank: 1,
    rollup: "base",
    share: 0.4,
    metrics: { totalBlobs: 200 },
  }),
  rankingItem({
    rank: 2,
    rollup: "arbitrum",
    share: 0.1,
    metrics: { totalBlobs: 50 },
  }),
];

const { container, render } = setupReducedMotionRoot();

async function renderCard(props: Partial<RankingCardProps> = {}) {
  await render(
    <RankingCard
      title="Blobs"
      metric="blobs"
      entity="rollup"
      items={ITEMS}
      {...props}
    />
  );

  return {
    rows: [...container.querySelectorAll("li:not([aria-hidden])")],
    skeletonRows: container.querySelectorAll('li[aria-hidden="true"]'),
    barWidths: [
      ...container.querySelectorAll<HTMLElement>(
        '[role="group"] > :first-child'
      ),
    ].map((bar) => bar.style.width),
    columnHeaders: [
      ...(container.querySelector('[data-testid="ranking-column-headers"]')
        ?.children ?? []),
    ].map((header) => header.textContent),
    revealDelays: [
      ...container.querySelectorAll<HTMLElement>("li.content-reveal"),
    ].map((row) => row.style.animationDelay),
  };
}

describe("RankingCard", () => {
  describe("when the card has rows", () => {
    it("should show the title", async () => {
      await renderCard();

      expect(container.querySelector("h3")?.textContent).toBe("Blobs");
    });

    it("should show one row for each item, in the order of the items", async () => {
      const { rows } = await renderCard();

      expect(rows).toHaveLength(2);
      expect(rows[0]?.textContent).toContain("Base");
      expect(rows[1]?.textContent).toContain("Arbitrum");
    });

    it("should make the bar of each row as long as its share", async () => {
      const { barWidths } = await renderCard();

      expect(barWidths).toEqual(["40%", "10%"]);
    });

    it("should show a header for each column", async () => {
      const { columnHeaders } = await renderCard();

      expect(columnHeaders).toEqual([
        "#",
        "Rollup",
        "Trend",
        "Blobs",
        "Share",
        "Change",
      ]);
    });

    it("should name the entity and the value columns by the ranking", async () => {
      const { columnHeaders } = await renderCard({
        entity: "address",
        metric: "fees",
      });

      expect(columnHeaders).toEqual([
        "#",
        "Address",
        "Trend",
        "Total fee",
        "Share",
        "Change",
      ]);
    });

    it("should show the rows one after the other", async () => {
      const { revealDelays } = await renderCard();

      expect(revealDelays).toEqual(["0ms", "30ms"]);
    });

    it("should show the rows that have no rank", async () => {
      const { rows } = await renderCard({
        metric: "fees",
        items: [
          rankingItem({ rank: 1, rollup: "base" }),
          rankingItem({
            rank: null,
            previousRank: null,
            rollup: "arbitrum",
            share: null,
            metrics: { totalFee: null, totalBlobBaseFee: 5n },
          }),
        ],
      });

      expect(rows).toHaveLength(2);
      expect(rows[1]?.textContent).toContain("Total fee not available");
    });
  });

  describe("when the card has a description", () => {
    it("should show a help icon after the title", async () => {
      await renderCard({ description: "The ranking by the number of blobs." });

      expect(
        container.querySelector('button[aria-label="More information"]')
      ).not.toBeNull();
    });
  });

  describe("when the card has no description", () => {
    it("should show no help icon", async () => {
      await renderCard();

      expect(
        container.querySelector('button[aria-label="More information"]')
      ).toBeNull();
    });
  });

  describe("when the rows load", () => {
    it("should show a skeleton in place of the rows", async () => {
      const { rows, skeletonRows } = await renderCard({
        items: undefined,
        isLoading: true,
      });

      expect(container.querySelector('[role="status"]')).not.toBeNull();
      expect(
        container.querySelector('[data-testid="ranking-column-headers"]')
      ).not.toBeNull();
      expect(skeletonRows).toHaveLength(10);
      expect(rows).toHaveLength(0);
    });

    it("should not show the empty state", async () => {
      await renderCard({ items: undefined, isLoading: true });

      expect(container.textContent).not.toContain("No activity in this window");
    });
  });

  describe("when the ranking has no rows", () => {
    it("should show the empty state", async () => {
      const { rows } = await renderCard({ items: [] });

      expect(rows).toHaveLength(0);
      expect(
        container.querySelector('[data-testid="ranking-column-headers"]')
      ).toBeNull();
      expect(container.textContent).toContain("No activity in this window");
    });
  });

  describe("when the request of the rows failed", () => {
    it("should tell that the ranking is not available", async () => {
      await renderCard({ items: undefined, isError: true });

      expect(container.textContent).toContain("The ranking is not available.");
      expect(container.querySelector('[role="status"]')).toBeNull();
    });
  });
});

// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { describe, expect, it, vi } from "vitest";

import { RankingCard } from "~/components/Rankings/RankingCard";
import type { RankingCardProps } from "~/components/Rankings/RankingCard";
import type { RankingItem } from "~/components/Rankings/helpers";
import { BLOB_SIZE, ETHER, rankingItem } from "./helpers/ranking-fixtures";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

// The rollup icons are SVG files that the tests cannot load. An icon shows
// its title.
vi.mock("@blobscan/rollups/icons", () => ({
  rollupIcons: new Proxy(
    {},
    {
      get:
        () =>
        ({ title }: { title?: string }) =>
          <span data-testid="rollup-icon">{title}</span>,
    }
  ),
}));

const ADDRESS = "0x5050f69a9786f081509234f1a7f4684b5e5b76c9";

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

  const tableRows = [...container.querySelectorAll("tbody tr")];
  const isSkeletonRow = (row: Element) =>
    row.querySelector('[data-testid="ranking-row-skeleton"]') !== null;

  return {
    rows: tableRows.filter((row) => !isSkeletonRow(row)),
    skeletonRows: tableRows.filter(isSkeletonRow),
    barWidths: [
      ...container.querySelectorAll<HTMLElement>(
        '[role="group"] > :first-child'
      ),
    ].map((bar) => bar.style.width),
    columnHeaders: [...container.querySelectorAll("thead th")].map(
      (header) => header.textContent
    ),
    revealDelays: [
      ...container.querySelectorAll<HTMLElement>("tr.content-reveal"),
    ].map((row) => row.style.animationDelay),
  };
}

/** Moves the pointer on a segment of a bar. Returns the text of its tooltip. */
async function hoverSegment(barLabel: string, segmentLabel: string) {
  const segment = container.querySelector(
    `[aria-label="${barLabel}"] > [aria-label="${segmentLabel}"]`
  );

  if (!segment) {
    throw new Error(`No segment ${segmentLabel} in the bar ${barLabel}`);
  }

  await act(async () => {
    segment.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    segment.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  return document.querySelector('[role="tooltip"]')?.textContent;
}

type RowProps = Pick<
  RankingCardProps,
  "metric" | "hasEthPrice" | "isSharePartial"
> & { item: RankingItem };

/** Shows a card with one row. Returns the content of the row. */
async function renderRow({
  item = rankingItem(),
  ...props
}: Partial<RowProps> = {}) {
  await renderCard({ items: [item], ...props });

  const getWidths = (selector: string) =>
    [...container.querySelectorAll<HTMLElement>(selector)].map(
      (segment) => segment.style.width
    );
  const text = (testId: string) =>
    container.querySelector(`[data-testid="${testId}"]`)?.textContent;

  return {
    rank: text("ranked-row-rank"),
    value: text("ranked-row-value"),
    secondary: text("ranked-row-secondary"),
    share: text("ranked-row-share"),
    // The share bar has one segment. The track shows after it.
    shareBarWidth: getWidths(
      '[aria-label="Blob space share"] > *, [aria-label="Share"] > *'
    )[0],
    hasFeePartsBar:
      container.querySelector('[aria-label="Fee parts"]') !== null,
    feeParts: [
      ...container.querySelectorAll('[aria-label="Fee parts"] > *'),
    ].map((part) => part.getAttribute("aria-label")),
    feePartWidths: getWidths('[aria-label="Fee parts"] > *'),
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
      expect(container.querySelector("thead")).not.toBeNull();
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
      expect(container.querySelector("thead")).toBeNull();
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

  describe("when the entity has a rank", () => {
    it("should show the rank", async () => {
      const { rank } = await renderRow({ item: rankingItem({ rank: 7 }) });

      expect(rank).toBe("7");
    });
  });

  describe("when the entity has no rank", () => {
    it("should show a dash in place of the rank", async () => {
      const { rank } = await renderRow({
        item: rankingItem({ rank: null, previousRank: null }),
      });

      expect(rank).toBe("–");
    });
  });

  describe("when the entity is a rollup", () => {
    it("should show the icon and the name of the rollup", async () => {
      await renderRow({ item: rankingItem({ rollup: "base" }) });

      expect(
        container.querySelector('[data-testid="rollup-icon"]')?.textContent
      ).toBe("Base");
      expect(container.textContent).toContain("Base");
      expect(container.querySelector("a")).toBeNull();
    });

    it("should show the identifier of a rollup that the app does not know", async () => {
      await renderRow({ item: rankingItem({ rollup: "newrollup" }) });

      expect(container.textContent).toContain("Newrollup");
    });
  });

  describe("when the entity is a sender address", () => {
    it("should link the short checksum address to the address page", async () => {
      await renderRow({
        item: rankingItem({ rollup: null, address: ADDRESS }),
      });

      const link = container.querySelector("a");

      expect(link?.getAttribute("href")).toBe(`/address/${ADDRESS}`);
      // The EIP-55 checksum form of the address.
      expect(link?.textContent).toBe("0x5050…76C9");
    });

    it("should show no rollup icon if the address has no rollup label", async () => {
      await renderRow({
        item: rankingItem({ rollup: null, address: ADDRESS }),
      });

      expect(container.querySelector('[data-testid="rollup-icon"]')).toBeNull();
    });

    it("should show the rollup icon if the address has a rollup label", async () => {
      await renderRow({
        item: rankingItem({ rollup: "base", address: ADDRESS }),
      });

      expect(
        container.querySelector('[data-testid="rollup-icon"]')?.textContent
      ).toBe("Base");
    });
  });

  describe("when the metric is a count", () => {
    it("should show the formatted value", async () => {
      const { value } = await renderRow({
        item: rankingItem({ metrics: { totalBlobs: 12345 } }),
        metric: "blobs",
      });

      expect(value).toBe("12,345");
    });

    it("should show no bar of fee parts", async () => {
      const { hasFeePartsBar } = await renderRow();

      expect(hasFeePartsBar).toBe(false);
    });
  });

  describe("when the share is known", () => {
    it("should show the share as a percentage", async () => {
      const { share } = await renderRow({
        item: rankingItem({ share: 0.1234 }),
      });

      expect(share).toBe("12.3%");
    });

    it("should make the bar below the share as long as the share", async () => {
      const { shareBarWidth } = await renderRow({
        item: rankingItem({ share: 0.25 }),
      });

      expect(shareBarWidth).toBe("25%");
    });

    it("should tell in a tooltip that the share is a part of the network total", async () => {
      await renderRow({ item: rankingItem({ share: 0.25 }) });

      expect(
        await hoverSegment("Blob space share", "Blob space share")
      ).toContain("25% of the network total");
    });
  });

  describe("when the share is a part of the entities that have a value", () => {
    it("should tell it in the tooltip of the share bar", async () => {
      await renderRow({
        item: rankingItem({ share: 0.25 }),
        metric: "fees",
        isSharePartial: true,
      });

      expect(await hoverSegment("Share", "Share")).toContain(
        "25% of the total of the entities that have a value"
      );
    });
  });

  describe("when the share is null", () => {
    it("should show a dash in place of the share", async () => {
      const { share } = await renderRow({ item: rankingItem({ share: null }) });

      expect(share).toBe("–");
    });

    it("should show an empty bar below the share", async () => {
      const { shareBarWidth } = await renderRow({
        item: rankingItem({ share: null }),
      });

      expect(shareBarWidth).toBeUndefined();
    });
  });

  describe("when the metric is the fees", () => {
    const fees = {
      totalBlobBaseFee: ETHER,
      totalExecutionBaseFee: 2n * ETHER,
      totalPriorityFee: ETHER,
      totalFee: 4n * ETHER,
      totalBlobBaseFeeUsd: 1000,
      totalFeeUsd: 4000,
    };

    it("should show the total fee in ether", async () => {
      const { value } = await renderRow({
        item: rankingItem({ metrics: fees }),
        metric: "fees",
      });

      expect(value).toBe("4 Ether");
    });

    it("should show the USD value if the network has an ETH price", async () => {
      const { secondary } = await renderRow({
        item: rankingItem({ metrics: fees }),
        metric: "fees",
        hasEthPrice: true,
      });

      expect(secondary).toBe("$4,000.00");
    });

    it("should show no USD value if the network has no ETH price", async () => {
      const { secondary } = await renderRow({
        item: rankingItem({ metrics: fees }),
        metric: "fees",
        hasEthPrice: false,
      });

      expect(secondary).toBeUndefined();
    });

    it("should split the bar into the three parts of the fee", async () => {
      const { feeParts, feePartWidths } = await renderRow({
        item: rankingItem({ metrics: fees }),
        metric: "fees",
      });

      expect(feeParts).toEqual(["Execution base", "Priority", "Blob"]);
      // A full bar is the total fee of the entity.
      expect(feePartWidths).toEqual(["50%", "25%", "25%"]);
    });

    it("should show the amount and the percentage of a fee part in a tooltip", async () => {
      await renderRow({
        item: rankingItem({ metrics: fees }),
        metric: "fees",
      });

      const tooltip = await hoverSegment("Fee parts", "Execution base");

      expect(tooltip).toContain("Execution base");
      expect(tooltip).toContain("2 Ether");
      expect(tooltip).toContain("50% of the total");
    });
  });

  describe("when the total fee is not available", () => {
    const fees = {
      totalBlobBaseFee: 3n * ETHER,
      totalExecutionBaseFee: null,
      totalPriorityFee: null,
      totalFee: null,
      totalBlobBaseFeeUsd: 3000,
      totalFeeUsd: null,
    };

    it("should show the blob fee as the value", async () => {
      const { value } = await renderRow({
        item: rankingItem({ rank: null, share: null, metrics: fees }),
        metric: "fees",
      });

      expect(value).toBe("3 Ether");
    });

    it("should tell that the total fee is not available", async () => {
      const { secondary } = await renderRow({
        item: rankingItem({ rank: null, share: null, metrics: fees }),
        metric: "fees",
      });

      expect(secondary).toBe("Total fee not available");
    });

    it("should show an empty bar of fee parts", async () => {
      const { hasFeePartsBar, feeParts } = await renderRow({
        item: rankingItem({ rank: null, share: null, metrics: fees }),
        metric: "fees",
      });

      expect(hasFeePartsBar).toBe(true);
      expect(feeParts).toEqual([]);
    });
  });

  describe("when the metric is the usage size", () => {
    it("should show the size in a byte unit", async () => {
      const { value } = await renderRow({
        item: rankingItem({
          metrics: { totalBlobUsageSize: BLOB_SIZE, totalBlobSize: BLOB_SIZE },
        }),
        metric: "usageSize",
      });

      expect(value).toBe("128 KiB");
    });

    it("should show the efficiency as a second value", async () => {
      const { secondary } = await renderRow({
        item: rankingItem({
          metrics: {
            totalBlobUsageSize: BLOB_SIZE / 4n,
            totalBlobSize: BLOB_SIZE,
          },
        }),
        metric: "usageSize",
      });

      expect(secondary).toBe("Efficiency 25%");
    });
  });

  describe("when the row renders", () => {
    it("should show the rank movement", async () => {
      await renderRow({ item: rankingItem({ rank: 1, previousRank: 4 }) });

      expect(
        container.querySelector('[aria-label="Up 3 positions"]')
      ).not.toBeNull();
    });

    it("should show a sparkline of the series", async () => {
      await renderRow({ item: rankingItem({ series: [1, 2, 3, 4] }) });

      const sparkline = container.querySelector('svg[role="img"]');

      expect(sparkline?.getAttribute("aria-label")).toBe(
        "Blobs in each period of the window"
      );
      expect(
        sparkline?.querySelector("polyline")?.getAttribute("points")?.split(" ")
      ).toHaveLength(4);
    });
  });
});

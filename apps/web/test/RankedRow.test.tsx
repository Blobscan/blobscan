// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";

import { RankedRow } from "~/components/Rankings/RankedRow";
import type { RankedRowProps } from "~/components/Rankings/RankedRow";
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

const REST_LABEL = "Difference from the first row";

const { container, render } = setupReducedMotionRoot();

async function renderRow(props: Partial<RankedRowProps> = {}) {
  await render(
    <ol>
      <RankedRow
        item={rankingItem()}
        metric="blobs"
        maxValue={100}
        {...props}
      />
    </ol>
  );

  // The segments of the bar that have a color. The last segment of a bar
  // has no color and fills the rest of the bar.
  const segments = [
    ...container.querySelectorAll<HTMLElement>('[role="group"] > *'),
  ].filter((segment) => segment.getAttribute("aria-label") !== REST_LABEL);
  const text = (testId: string) =>
    container.querySelector(`[data-testid="${testId}"]`)?.textContent;

  return {
    rank: text("ranked-row-rank"),
    value: text("ranked-row-value"),
    secondary: text("ranked-row-secondary"),
    share: text("ranked-row-share"),
    narrowShare: text("ranked-row-share-narrow"),
    barWidth: segments[0]?.style.width,
    barWidths: segments.map((segment) => segment.style.width),
    feeParts: [...container.querySelectorAll('[aria-label="Fee parts"] > *')]
      .map((part) => part.getAttribute("aria-label"))
      .filter((label) => label !== REST_LABEL),
  };
}

describe("RankedRow", () => {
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

    it("should make the bar in proportion to the first row", async () => {
      const { barWidth } = await renderRow({
        item: rankingItem({ metrics: { totalTransactions: 25 } }),
        metric: "transactions",
        maxValue: 100,
      });

      expect(barWidth).toBe("25%");
    });

    it("should fill the bar of the first row", async () => {
      const { barWidth } = await renderRow({
        item: rankingItem({ metrics: { totalBlobs: 80 } }),
        maxValue: 80,
      });

      expect(barWidth).toBe("100%");
    });
  });

  describe("when the share is known", () => {
    it("should show the share as a percentage", async () => {
      const { share } = await renderRow({
        item: rankingItem({ share: 0.1234 }),
      });

      expect(share).toBe("12.3%");
    });

    it("should show the same share in the place for narrow screens", async () => {
      const { narrowShare } = await renderRow({
        item: rankingItem({ share: 0.1234 }),
      });

      expect(narrowShare).toBe("12.3%");
    });
  });

  describe("when the share is null", () => {
    it("should show a dash in place of the share", async () => {
      const { share } = await renderRow({ item: rankingItem({ share: null }) });

      expect(share).toBe("–");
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
      const { feeParts, barWidths } = await renderRow({
        item: rankingItem({ metrics: fees }),
        metric: "fees",
        maxValue: Number(8n * ETHER),
      });

      expect(feeParts).toEqual([
        "Blob fee: 1 Ether",
        "Execution base fee: 2 Ether",
        "Priority fee: 1 Ether",
      ]);
      // The total fee is half of the first row.
      expect(barWidths).toEqual(["12.5%", "25%", "12.5%"]);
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

    it("should show an empty bar", async () => {
      const { feeParts, barWidth } = await renderRow({
        item: rankingItem({ rank: null, share: null, metrics: fees }),
        metric: "fees",
        maxValue: Number(8n * ETHER),
      });

      expect(feeParts).toEqual([]);
      expect(barWidth).toBeUndefined();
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

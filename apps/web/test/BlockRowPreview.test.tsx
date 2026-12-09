// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BlockRowPreview } from "../src/components/RowPreviews/BlockRowPreview";
import type { BlockRowPreviewProps } from "../src/components/RowPreviews/BlockRowPreview";

function blobs(count: number) {
  return Array.from({ length: count }, () => ({}));
}

function render(props: Partial<BlockRowPreviewProps> = {}) {
  const container = document.createElement("div");

  container.innerHTML = renderToStaticMarkup(
    <BlockRowPreview
      number={23_914_207}
      slot={13_158_402}
      time="12 seconds ago"
      transactions={[
        { rollup: "arbitrum", category: "rollup", blobs: blobs(3) },
        { rollup: "base", category: "rollup", blobs: blobs(6) },
        { rollup: null, category: "other", blobs: blobs(2) },
      ]}
      blobParams={{ maxBlobsPerBlock: 21, targetBlobsPerBlock: 14 }}
      blobGasBaseFee={BigInt(1_000_000_000)}
      blobGasPrice={BigInt(1_000_000_000)}
      etherUnit="Gwei"
      {...props}
    />
  );

  return container;
}

function getLegend(container: HTMLElement) {
  return [...container.querySelectorAll("li")].map((item) => item.textContent);
}

describe("BlockRowPreview", () => {
  describe("when the block has blobs of rollups and other senders", () => {
    it("should list the rollups by blob count, with the others last", () => {
      const container = render();

      expect(getLegend(container)).toEqual(["Base 6", "Arbitrum 3", "Other 2"]);
    });

    it("should draw one bar segment for each group", () => {
      const container = render();
      const segments = container.querySelectorAll(
        "[data-testid='rollup-bar'] > div"
      );

      expect(segments).toHaveLength(3);
    });
  });

  describe("when the block is below the target", () => {
    it("should show how many blobs are missing to reach the target", () => {
      const container = render();

      expect(container.textContent).toContain("11 of 21 blobs");
      expect(container.textContent).toContain("3 below target");
    });
  });

  describe("when the block is above the target", () => {
    it("should show how many blobs are above the target", () => {
      const container = render({
        transactions: [
          { rollup: "base", category: "rollup", blobs: blobs(16) },
        ],
      });

      expect(container.textContent).toContain("2 above target");
    });
  });

  describe("when the block is at the target", () => {
    it("should say that the block is at the target", () => {
      const container = render({
        transactions: [
          { rollup: "base", category: "rollup", blobs: blobs(14) },
        ],
      });

      expect(container.textContent).toContain("at target");
    });
  });
});

// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TransactionRowPreview } from "../src/components/RowPreviews/TransactionRowPreview";
import type { TransactionRowPreviewProps } from "../src/components/RowPreviews/TransactionRowPreview";

const BLOB_SIZE = 131_072;

function render(props: Partial<TransactionRowPreviewProps> = {}) {
  const container = document.createElement("div");

  container.innerHTML = renderToStaticMarkup(
    <TransactionRowPreview
      hash={`0x${"a".repeat(64)}`}
      from={`0x${"1".repeat(40)}`}
      to={`0x${"2".repeat(40)}`}
      blobs={[
        { size: BLOB_SIZE, usageSize: BLOB_SIZE },
        { size: BLOB_SIZE, usageSize: BLOB_SIZE / 4 },
      ]}
      blobGasBaseFee={BigInt(1_000_000_000)}
      blobGasMaxFee={BigInt(2_000_000_000)}
      blobGasPrice={BigInt(1_000_000_000)}
      {...props}
    />
  );

  return container;
}

function getBlobFills(container: HTMLElement) {
  return [
    ...container.querySelectorAll<HTMLElement>(
      "[data-testid='blob-strip'] > div > div"
    ),
  ].map((fill) => fill.style.width);
}

describe("TransactionRowPreview", () => {
  describe("when the transaction has blobs", () => {
    it("should show one box for each blob, filled by its usage", () => {
      const container = render();

      expect(getBlobFills(container)).toEqual(["100%", "25%"]);
    });

    it("should show the number of blobs and the total usage", () => {
      const container = render();

      expect(container.textContent).toContain("2 blobs");
      expect(container.textContent).toContain("160 KiB used of 256 KiB");
    });
  });

  describe("when the transaction has an execution status", () => {
    it("should show the status", () => {
      const container = render({ executionStatus: "failed" });

      expect(container.textContent).toContain("Failed");
    });
  });

  describe("when the transaction has no execution status", () => {
    it("should not show a status", () => {
      const container = render({ executionStatus: null });

      expect(container.textContent).not.toContain("Success");
      expect(container.textContent).not.toContain("Failed");
    });
  });

  describe("when the sender is not a rollup", () => {
    it("should not show a rollup badge", () => {
      const container = render({ rollup: "arbitrum", category: "other" });

      expect(container.textContent).not.toContain("Arbitrum");
    });
  });
});

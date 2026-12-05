import type { ComponentProps, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { BlobTransactionsTable } from "../src/components/BlobTransactionsTable";
import { toBlobTransactionsPageCursor } from "../src/utils/blob-page";

vi.mock("~/components/Cards/Card", () => ({
  Card: ({ header, children }: { header: ReactNode; children: ReactNode }) => (
    <div>
      {header}
      {children}
    </div>
  ),
}));
vi.mock("~/components/Table", () => ({
  Table: ({ rows }: { rows?: { cells: unknown[] }[] }) => (
    <div data-rows={rows?.length ?? 0} />
  ),
}));
vi.mock("~/components/Pagination", () => ({
  Pagination: ({ hasCursor }: { hasCursor: boolean }) => (
    <nav data-has-cursor={String(hasCursor)} />
  ),
}));
vi.mock("~/components/Badges/CountBadge", () => ({ CountBadge: () => null }));
vi.mock("~/components/Toggles", () => ({ TimestampToggle: () => null }));
vi.mock("react-loading-skeleton", () => ({ default: () => null }));

type Props = ComponentProps<typeof BlobTransactionsTable>;

const POSITION = {
  txHash: "0xtx",
  index: 0,
  txIndex: 0,
  blockHash: "0xblock",
  blockNumber: 1,
  blockTimestamp: new Date("2024-01-01T00:00:00Z"),
} as NonNullable<Props["transactions"]>[number];

function render(props: Partial<Props>) {
  return renderToStaticMarkup(
    <BlobTransactionsTable
      transactions={[POSITION]}
      pagination={{ nextCursor: null, previousCursor: null }}
      page={1}
      hasCursor={false}
      pageSize={10}
      totalTransactions={2}
      loading={false}
      onPageChange={() => undefined}
      {...props}
    />
  );
}

describe("BlobTransactionsTable", () => {
  describe("when the page loads", () => {
    it("should show a skeleton row for each row of the page", () => {
      expect(render({ transactions: undefined, loading: true })).toContain(
        'data-rows="10"'
      );
    });
  });

  describe("when the page request fails", () => {
    it("should show the error and no rows", () => {
      const html = render({ transactions: undefined, error: "Bad cursor" });

      expect(html).toContain('data-rows="0"');
      expect(html).toContain("Bad cursor");
    });
  });

  describe("when the page has transactions", () => {
    it("should show one row for each transaction", () => {
      expect(render({})).toContain('data-rows="1"');
    });
  });

  describe("when the URL has a cursor", () => {
    it("should enable First also if the page number is 1", () => {
      expect(render({ page: 1, hasCursor: true })).toContain(
        'data-has-cursor="true"'
      );
    });
  });

  describe("when the blob is only in reorged blocks", () => {
    it("should show the reorged message and no pagination", () => {
      const html = render({ transactions: [], totalTransactions: 0 });

      expect(html).toContain("This blob is only in reorged blocks.");
      expect(html).not.toContain("data-has-cursor");
      expect(html).not.toContain("data-rows");
    });
  });
});

describe("toBlobTransactionsPageCursor", () => {
  describe("when the new page is the first page", () => {
    it("should return no cursor, also with a previous cursor", () => {
      expect(toBlobTransactionsPageCursor("previous_token", 1)).toBeNull();
      expect(toBlobTransactionsPageCursor(null)).toBeNull();
    });
  });

  describe("when the new page is after the first page", () => {
    it("should return the cursor", () => {
      expect(toBlobTransactionsPageCursor("next_token", 2)).toBe("next_token");
    });
  });
});

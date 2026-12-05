import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { SeoMetaTags } from "../src/components/SeoMetaTags";

vi.mock("next/head", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

const ORIGIN = "https://blobscan.com";
const VERSIONED_HASH = `0x01${"cd".repeat(31)}`;

describe("SeoMetaTags", () => {
  describe("when a canonical URL is set", () => {
    it("should render the canonical link", () => {
      const markup = renderToStaticMarkup(
        <SeoMetaTags canonicalUrl={`${ORIGIN}/blob/${VERSIONED_HASH}`} />
      );

      expect(markup).toContain(
        `<link rel="canonical" href="${ORIGIN}/blob/${VERSIONED_HASH}"/>`
      );
    });
  });

  describe("when no canonical URL is set", () => {
    it("should not render a canonical link", () => {
      const markup = renderToStaticMarkup(<SeoMetaTags title="Blob" />);

      expect(markup).not.toContain('rel="canonical"');
    });
  });
});

import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { PageSeoMetaTags, SeoMetaTags } from "../src/components/SeoMetaTags";
import type { PageSeo } from "../src/components/SeoMetaTags";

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

  describe("when a description is set", () => {
    it("should render the description in each description tag", () => {
      const markup = renderToStaticMarkup(
        <SeoMetaTags title="Blobs" description="All the blobs." />
      );

      expect(markup).toContain(
        '<meta name="description" content="All the blobs."/>'
      );
      expect(markup).toContain(
        '<meta property="og:description" content="All the blobs."/>'
      );
      expect(markup).toContain(
        '<meta name="twitter:description" content="All the blobs."/>'
      );
    });
  });

  describe("when no title and no description are set", () => {
    it("should render the title and the description of the site", () => {
      const markup = renderToStaticMarkup(<SeoMetaTags />);

      expect(markup).toContain("<title>Blobscan</title>");
      expect(markup).toContain(
        '<meta property="og:title" content="Blobscan"/>'
      );
      expect(markup).toMatch(
        /<meta name="description" content="Blobscan is the first EIP4844[^"]+"\/>/
      );
    });
  });
});

describe("PageSeoMetaTags", () => {
  function createPage(seo?: PageSeo<{ page: string }>) {
    return Object.assign(() => null, { seo });
  }

  describe("when the page has static SEO values", () => {
    it("should render the title and the description of the page", () => {
      const page = createPage({
        title: "Blobs",
        description: "All the blobs.",
      });

      const markup = renderToStaticMarkup(
        <PageSeoMetaTags page={page} pageProps={{}} />
      );

      expect(markup).toContain("<title>Blobs | Blobscan</title>");
      expect(markup).toContain(
        '<meta name="description" content="All the blobs."/>'
      );
    });
  });

  describe("when the SEO values of the page are a function", () => {
    it("should get the values from the page props", () => {
      const page = createPage(({ page }) => ({ title: `${page} Stats` }));

      const markup = renderToStaticMarkup(
        <PageSeoMetaTags page={page} pageProps={{ page: "Blobs" }} />
      );

      expect(markup).toContain("<title>Blobs Stats | Blobscan</title>");
    });
  });

  describe("when the page has no SEO values", () => {
    it("should render the title of the site", () => {
      const markup = renderToStaticMarkup(
        <PageSeoMetaTags page={createPage()} pageProps={{}} />
      );

      expect(markup).toContain("<title>Blobscan</title>");
    });
  });
});

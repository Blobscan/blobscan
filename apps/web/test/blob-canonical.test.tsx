import type { ReactNode } from "react";
import { readFileSync } from "fs";
import path from "path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { getBlobCanonicalUrl } from "../src/canonical";
import { BlobLink } from "../src/components/BlobLink";
import { SeoMetaTags } from "../src/components/SeoMetaTags";

vi.mock("next/head", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

const ORIGIN = "https://blobscan.com";
const VERSIONED_HASH = `0x01${"cd".repeat(31)}`;
const COMMITMENT = `0x${"ab".repeat(48)}`;
const CANONICAL_URL = `${ORIGIN}/blob/${VERSIONED_HASH}`;

describe("Blob canonical URL", () => {
  describe("when the route id is a versioned hash", () => {
    it("should return the URL before the blob loads", () => {
      expect(
        getBlobCanonicalUrl({
          blobId: VERSIONED_HASH,
          loadedVersionedHash: undefined,
          origin: ORIGIN,
        })
      ).toBe(CANONICAL_URL);
    });
  });

  describe("when the route id is a KZG commitment", () => {
    it("should return undefined before the blob loads", () => {
      expect(
        getBlobCanonicalUrl({
          blobId: COMMITMENT,
          loadedVersionedHash: undefined,
          origin: ORIGIN,
        })
      ).toBeUndefined();
    });

    it("should use the versioned hash of the loaded blob", () => {
      expect(
        getBlobCanonicalUrl({
          blobId: COMMITMENT,
          loadedVersionedHash: VERSIONED_HASH,
          origin: ORIGIN,
        })
      ).toBe(CANONICAL_URL);
    });
  });

  describe("when the route id is a versioned hash in capital letters", () => {
    it("should use the versioned hash of the loaded blob", () => {
      expect(
        getBlobCanonicalUrl({
          blobId: VERSIONED_HASH.toUpperCase().replace("0X", "0x"),
          loadedVersionedHash: VERSIONED_HASH,
          origin: ORIGIN,
        })
      ).toBe(CANONICAL_URL);
    });
  });

  describe("when there is no valid versioned hash", () => {
    it.each(["0", "0x02" + "cd".repeat(31), "not-a-hash", undefined])(
      "should return undefined for %s",
      (blobId) => {
        expect(
          getBlobCanonicalUrl({
            blobId,
            loadedVersionedHash: undefined,
            origin: ORIGIN,
          })
        ).toBeUndefined();
      }
    );
  });

  describe("when the origin is not known", () => {
    it("should return undefined", () => {
      expect(
        getBlobCanonicalUrl({
          blobId: VERSIONED_HASH,
          loadedVersionedHash: VERSIONED_HASH,
          origin: undefined,
        })
      ).toBeUndefined();
    });
  });

  describe("when the origin is a different host", () => {
    it("should use that host", () => {
      expect(
        getBlobCanonicalUrl({
          blobId: VERSIONED_HASH,
          loadedVersionedHash: undefined,
          origin: "https://staging.example.com",
        })
      ).toBe(`https://staging.example.com/blob/${VERSIONED_HASH}`);
    });
  });
});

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

describe("BlobLink", () => {
  describe("when the link has a position", () => {
    it("should link to the position URL with nofollow", () => {
      const markup = renderToStaticMarkup(
        <BlobLink
          versionedHash={VERSIONED_HASH}
          position={{ txHash: "0x02", index: 3 }}
        />
      );

      expect(markup).toContain(
        `href="/blob/${VERSIONED_HASH}?tx=0x02&amp;index=3"`
      );
      expect(markup).toContain('rel="nofollow"');
    });
  });

  describe("when the link has no position", () => {
    it("should link to the blob URL without a rel", () => {
      const markup = renderToStaticMarkup(
        <BlobLink versionedHash={VERSIONED_HASH} />
      );

      expect(markup).toContain(`href="/blob/${VERSIONED_HASH}"`);
      expect(markup).not.toContain("rel=");
    });
  });

  describe("when the link has children", () => {
    it("should show the children in place of the versioned hash", () => {
      const markup = renderToStaticMarkup(
        <BlobLink versionedHash={VERSIONED_HASH}>short</BlobLink>
      );

      expect(markup).toContain(">short<");
      expect(markup).not.toContain(`>${VERSIONED_HASH}<`);
    });
  });
});

describe("robots.txt", () => {
  describe("when a crawler reads it", () => {
    it("should block blob URLs that have a query", () => {
      const robots = readFileSync(
        path.resolve(__dirname, "../public/robots.txt"),
        "utf8"
      );

      expect(robots).toMatch(/^User-agent: \*$/m);
      expect(robots).toMatch(/^Disallow: \/blob\/\*\?$/m);
    });
  });
});

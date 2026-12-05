import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BlobLink } from "../src/components/BlobLink";

const VERSIONED_HASH = `0x01${"cd".repeat(31)}`;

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

import { describe, expect, it } from "vitest";

import { getBlobCanonicalUrl } from "../src/canonical";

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

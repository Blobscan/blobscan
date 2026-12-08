import { describe, expect, it } from "vitest";

import { formatBytesInWords } from "~/utils";

describe("formatBytesInWords", () => {
  describe("when no unit is given", () => {
    it("should use the best unit, with its name written out", () => {
      expect(formatBytesInWords(1.5 * 1024 ** 3)).toBe("1.5 gibibytes");
    });
  });

  describe("when a unit is given", () => {
    it("should use that unit", () => {
      expect(formatBytesInWords(512 * 1024 ** 2, { unit: "GiB" })).toBe(
        "0.5 gibibytes"
      );
    });
  });

  describe("when the amount is exactly 1", () => {
    it("should use the singular name", () => {
      expect(formatBytesInWords(1024)).toBe("1 kibibyte");
    });
  });
});

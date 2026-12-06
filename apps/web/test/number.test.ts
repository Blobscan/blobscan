import { describe, expect, it } from "vitest";

import { formatShare } from "~/utils";

describe("formatShare", () => {
  describe("when the total is more than 0", () => {
    it("should give the percentage with at most one fraction digit", () => {
      expect(formatShare(1, 3)).toBe("33.3%");
      expect(formatShare(1, 4)).toBe("25%");
    });
  });

  describe("when the total is 0", () => {
    it("should give 0%", () => {
      expect(formatShare(5, 0)).toBe("0%");
    });
  });
});

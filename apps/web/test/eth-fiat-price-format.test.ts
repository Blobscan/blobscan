import { describe, expect, it } from "vitest";

import { formatEthFiatPrice, formatFullEthFiatPrice } from "../src/utils";

describe("formatEthFiatPrice", () => {
  describe("when the amount is $0.01 or more", () => {
    it.each([
      [104.9292046336, "$104.93"],
      ["3200", "$3,200.00"],
      [0.01, "$0.01"],
      [0.50987270144, "$0.51"],
      [1234567.891, "$1,234,567.89"],
    ])("should show %s with 2 decimals as %s", (value, expected) => {
      expect(formatEthFiatPrice(value)).toBe(expected);
    });
  });

  describe("when the amount is less than $0.01", () => {
    it.each([
      [0.0000000014778761216, "$0.0000000015"],
      ["0.0012345", "$0.0012"],
      [0.000000001, "$0.0000000010"],
      [0.0000000020395, "$0.0000000020"],
      [0.003, "$0.0030"],
    ])("should show %s with 2 significant digits as %s", (value, expected) => {
      expect(formatEthFiatPrice(value)).toBe(expected);
    });
  });

  describe("when the amount rounds up to $0.01", () => {
    it("should show 2 decimals", () => {
      expect(formatEthFiatPrice(0.00999)).toBe("$0.01");
      expect(formatEthFiatPrice(0.00995)).toBe("$0.01");
    });
  });

  describe("when the amount is zero", () => {
    it("should show $0.00", () => {
      expect(formatEthFiatPrice(0)).toBe("$0.00");
      expect(formatEthFiatPrice("0")).toBe("$0.00");
    });
  });
});

describe("formatFullEthFiatPrice", () => {
  describe("when the amount has many decimals", () => {
    it("should show all the decimals", () => {
      expect(formatFullEthFiatPrice(0.0000000014778761216)).toBe(
        "$0.0000000014778761216"
      );
      expect(formatFullEthFiatPrice(104.9292046336)).toBe("$104.9292046336");
    });
  });
});

import { describe, expect, it } from "vitest";

import {
  createUsdPropsGetter,
  resolveEthPriceMode,
} from "../src/utils/eth-price-mode";

describe("createUsdPropsGetter", () => {
  describe("when the mode is block-time", () => {
    it("should keep the API USD amount and the block price", () => {
      const getUsdProps = createUsdPropsGetter({
        mode: "block-time",
        blockEthUsdPrice: 3200,
        currentEthUsdPrice: 4000,
      });

      expect(getUsdProps("7")).toEqual({ usdAmount: "7", ethUsdPrice: 3200 });
    });
  });

  describe("when the mode is current", () => {
    it("should ignore the API USD amount and use the current price", () => {
      const getUsdProps = createUsdPropsGetter({
        mode: "current",
        blockEthUsdPrice: 3200,
        currentEthUsdPrice: 4000,
      });

      expect(getUsdProps("7")).toEqual({ ethUsdPrice: 4000 });
    });
  });

  describe("when the mode is current and there is no current price", () => {
    it("should use the block-time values", () => {
      const getUsdProps = createUsdPropsGetter({
        mode: "current",
        blockEthUsdPrice: 3200,
        currentEthUsdPrice: null,
      });

      expect(getUsdProps("7")).toEqual({ usdAmount: "7", ethUsdPrice: 3200 });
    });
  });
});

describe("resolveEthPriceMode", () => {
  describe("when the block and the app state have a price", () => {
    it("should keep the selected mode", () => {
      expect(
        resolveEthPriceMode({
          selectedMode: "current",
          blockEthUsdPrice: 3200,
          currentEthUsdPrice: 4000,
        })
      ).toBe("current");
    });
  });

  describe("when the app state has no current price", () => {
    it("should return block-time", () => {
      expect(
        resolveEthPriceMode({
          selectedMode: "current",
          blockEthUsdPrice: 3200,
          currentEthUsdPrice: null,
        })
      ).toBe("block-time");
    });
  });

  describe.each([null, undefined, 0])(
    "when the block price is %s",
    (blockEthUsdPrice) => {
      // Without a block price, the page does not show the toggle, and the
      // user cannot go back to block-time.
      it("should return block-time", () => {
        expect(
          resolveEthPriceMode({
            selectedMode: "current",
            blockEthUsdPrice,
            currentEthUsdPrice: 4000,
          })
        ).toBe("block-time");
      });
    }
  );
});

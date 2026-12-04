import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EthPriceDisplay } from "../src/components/Displays/EthPriceDisplay";
import { EtherDisplay } from "../src/components/Displays/EtherDisplay";
import {
  getUsdDisplayProps,
  resolveEthPriceMode,
} from "../src/utils/eth-price-mode";

const LATEST_ETH_PRICE = { usdPrice: 4000, timestamp: new Date() };
const BLOCK_TIMESTAMP = new Date(2026, 11, 4, 20, 14, 10);

describe("getUsdDisplayProps", () => {
  describe("when the mode is block-time", () => {
    it("should keep the API USD amount and the block price", () => {
      expect(
        getUsdDisplayProps({
          mode: "block-time",
          blockEthUsdPrice: 3200,
          currentEthUsdPrice: 4000,
          usdAmount: "7",
        })
      ).toEqual({ usdAmount: "7", ethUsdPrice: 3200 });
    });
  });

  describe("when the mode is current", () => {
    it("should ignore the API USD amount and use the current price", () => {
      expect(
        getUsdDisplayProps({
          mode: "current",
          blockEthUsdPrice: 3200,
          currentEthUsdPrice: 4000,
          usdAmount: "7",
        })
      ).toEqual({ ethUsdPrice: 4000 });
    });
  });

  describe("when the mode is current and there is no current price", () => {
    it("should use the block-time values", () => {
      expect(
        getUsdDisplayProps({
          mode: "current",
          blockEthUsdPrice: 3200,
          currentEthUsdPrice: null,
          usdAmount: "7",
        })
      ).toEqual({ usdAmount: "7", ethUsdPrice: 3200 });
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

describe("EtherDisplay", () => {
  describe("when the USD calculation has a floating-point error", () => {
    it("should show the rounded USD amount", () => {
      // 0.000131072 * 3890.02 is 0.50987270144000001 in floating point.
      const markup = renderToStaticMarkup(
        <EtherDisplay weiAmount={131072000000000n} ethUsdPrice={3890.02} />
      );

      expect(markup).toContain("($0.50987270144)");
    });
  });
});

describe("EthPriceDisplay", () => {
  describe("when the mode is block-time", () => {
    it("should show the block price and the toggle", () => {
      const markup = renderToStaticMarkup(
        <EthPriceDisplay
          blockEthUsdPrice={3200}
          blockTimestamp={BLOCK_TIMESTAMP}
          latestEthPrice={LATEST_ETH_PRICE}
          mode="block-time"
          onModeChange={() => undefined}
        />
      );

      expect(markup).toContain("$3,200.00");
      expect(markup).toContain(
        'aria-label="Show USD values with the current ETH price"'
      );
    });
  });

  describe("when the mode is current", () => {
    it("should show the current price without its age", () => {
      const markup = renderToStaticMarkup(
        <EthPriceDisplay
          blockEthUsdPrice={3200}
          blockTimestamp={BLOCK_TIMESTAMP}
          latestEthPrice={LATEST_ETH_PRICE}
          mode="current"
          onModeChange={() => undefined}
        />
      );

      expect(markup).toContain("$4,000.00");
      // The age is in the tooltip. In the row, it changes the width of the
      // row when the mode changes.
      expect(markup).not.toContain("updated");
      expect(markup).toContain(
        'aria-label="Show USD values with the ETH price at block time"'
      );
    });
  });

  describe("when there is no current price", () => {
    it("should not show the toggle", () => {
      const markup = renderToStaticMarkup(
        <EthPriceDisplay
          blockEthUsdPrice={3200}
          blockTimestamp={BLOCK_TIMESTAMP}
          latestEthPrice={null}
          mode="block-time"
          onModeChange={() => undefined}
        />
      );

      expect(markup).toContain("$3,200.00");
      expect(markup).not.toContain("<button");
    });
  });
});

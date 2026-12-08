import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EthPriceDisplay } from "../src/components/Displays/EthPriceDisplay";
import type { EthPriceMode } from "../src/components/Toggles";

// These tests render on the server, without a DOM. In a DOM environment the
// tooltip uses useLayoutEffect, and the server renderer warns about it.

// A local time, so that the expected text does not depend on the time zone.
const BLOCK_TIMESTAMP = new Date(2026, 11, 4, 20, 14, 10);

function renderRow(mode: EthPriceMode) {
  return renderToStaticMarkup(
    <EthPriceDisplay
      blockEthUsdPrice={3200}
      blockTimestamp={BLOCK_TIMESTAMP}
      latestEthPrice={{ usdPrice: 4000, timestamp: new Date() }}
      mode={mode}
      onModeChange={() => undefined}
    />
  );
}

describe("EthPriceDisplay", () => {
  describe("when the mode is block-time", () => {
    it("should show the block price and the toggle", () => {
      const markup = renderRow("block-time");

      expect(markup).toContain("$3,200.00");
      expect(markup).toContain(
        'aria-label="Show USD values with the current ETH price"'
      );
    });
  });

  describe("when the mode is current", () => {
    it("should show the current price without its age", () => {
      const markup = renderRow("current");

      expect(markup).toContain("$4,000.00");
      // The age is in the tooltip. In the row, it changes the width of the
      // row when the mode changes.
      expect(markup.toLowerCase()).not.toContain("updated");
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

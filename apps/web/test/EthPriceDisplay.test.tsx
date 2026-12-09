// @vitest-environment happy-dom

import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EthPriceDisplay } from "../src/components/Displays/EthPriceDisplay";
import type { EthPriceMode } from "../src/components/Toggles";

// A local time, so that the expected text does not depend on the time zone.
const BLOCK_TIMESTAMP = new Date(2026, 11, 4, 20, 14, 10);

const container = document.createElement("div");
document.body.appendChild(container);
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function openTooltip(mode: EthPriceMode) {
  act(() => {
    root.render(
      <EthPriceDisplay
        blockEthUsdPrice={3200}
        blockTimestamp={BLOCK_TIMESTAMP}
        latestEthPrice={{ usdPrice: 4000, timestamp: new Date() }}
        mode={mode}
        onModeChange={() => undefined}
      />
    );
  });

  const toggle = container.querySelector("button");

  expect(toggle).not.toBeNull();

  await act(async () => toggle?.focus());
}

function getTooltipText() {
  return document.querySelector('[role="tooltip"]')?.textContent;
}

describe("EthPriceDisplay", () => {
  describe("when the mode is block-time", () => {
    it("should show the minute of the block price in the tooltip", async () => {
      await openTooltip("block-time");

      expect(getTooltipText()).toBe("Price from Dec 4, 2026 8:14 PM");
    });
  });

  describe("when the mode is current", () => {
    it("should show the age of the current price in the tooltip", async () => {
      await openTooltip("current");

      expect(getTooltipText()).toBe("Updated a few seconds ago");
    });
  });

  describe("when the tooltip of the current price stays open", () => {
    it("should update the age of the price", async () => {
      vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });

      await openTooltip("current");

      expect(getTooltipText()).toBe("Updated a few seconds ago");

      act(() => {
        vi.advanceTimersByTime(2 * 60_000);
      });

      expect(getTooltipText()).toBe("Updated 2 minutes ago");
    });
  });
});

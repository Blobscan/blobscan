// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EthPriceModeToggle } from "../src/components/Toggles";

const container = document.createElement("div");
document.body.appendChild(container);
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function renderToggle(onChange: (mode: string) => void) {
  act(() => {
    root.render(
      <EthPriceModeToggle
        mode="block-time"
        onChange={onChange}
        tooltip="Price from Dec 4, 2026 8:14 PM"
      />
    );
  });

  return container.querySelector("button") as HTMLButtonElement;
}

describe("EthPriceModeToggle", () => {
  describe("when the user clicks the toggle", () => {
    it("should select the other mode after the label slide", () => {
      const onChange = vi.fn();
      const toggle = renderToggle(onChange);

      act(() => toggle.click());

      expect(onChange).not.toHaveBeenCalled();
      expect(toggle.getAttribute("aria-label")).toBe(
        "Show USD values with the ETH price at block time"
      );

      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(onChange).toHaveBeenCalledWith("current");
    });
  });

  describe("when the user prefers reduced motion", () => {
    it("should select the other mode at once", () => {
      vi.spyOn(window, "matchMedia").mockImplementation(
        (query) =>
          ({
            matches: query.includes("reduce"),
            media: query,
            onchange: null,
            addListener: () => undefined,
            removeListener: () => undefined,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            dispatchEvent: () => false,
          } as MediaQueryList)
      );
      const onChange = vi.fn();
      const toggle = renderToggle(onChange);

      act(() => toggle.click());

      expect(onChange).toHaveBeenCalledWith("current");
    });
  });
});

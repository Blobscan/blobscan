// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { describe, expect, it, vi } from "vitest";

import { SlideToggle } from "~/components/Toggles";

type Mode = "percentage" | "count";

const LABELS: Record<Mode, string> = {
  percentage: "Percentage",
  count: "Count",
};

function renderToggle(value: Mode, onChange: (value: Mode) => void) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  const container = document.createElement("div");
  const root = createRoot(container);

  act(() => {
    root.render(
      <SlideToggle
        options={["percentage", "count"]}
        value={value}
        onChange={onChange}
        labels={LABELS}
        variant="control"
      />
    );
  });

  return { button: container.querySelector("button"), root };
}

describe("SlideToggle", () => {
  describe("when the user clicks the toggle", () => {
    it("should change to the other value", () => {
      const onChange = vi.fn();
      const { button, root } = renderToggle("percentage", onChange);

      act(() => {
        button?.click();
      });

      expect(onChange).toHaveBeenCalledWith("count");
      act(() => root.unmount());
    });

    it("should change back from the second value to the first value", () => {
      const onChange = vi.fn();
      const { button, root } = renderToggle("count", onChange);

      act(() => {
        button?.click();
      });

      expect(onChange).toHaveBeenCalledWith("percentage");
      act(() => root.unmount());
    });
  });

  describe("when it shows a value", () => {
    it("should name the other value in its label", () => {
      const { button, root } = renderToggle("percentage", vi.fn());

      expect(button?.getAttribute("aria-label")).toBe("Show values in Count");
      act(() => root.unmount());
    });
  });
});

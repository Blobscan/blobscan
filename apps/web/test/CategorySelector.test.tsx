// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CATEGORY_OPTIONS,
  CategorySelector,
} from "~/components/Selectors/CategorySelector";
import type { CategorySelectorOption } from "~/components/Selectors/CategorySelector";

const container = document.createElement("div");
document.body.appendChild(container);
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

function renderSelector(
  selected: CategorySelectorOption | null,
  onChange = vi.fn()
) {
  act(() => {
    root.render(<CategorySelector selected={selected} onChange={onChange} />);
  });

  return onChange;
}

async function openOptions() {
  const toggle = [...container.querySelectorAll("button")].find((button) =>
    button.querySelector("svg")
  );

  await act(async () => {
    toggle?.dispatchEvent(
      new MouseEvent("mousedown", { bubbles: true, button: 0 })
    );
    toggle?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  return [...document.querySelectorAll<HTMLElement>('[role="option"]')];
}

describe("CategorySelector", () => {
  describe("when no category is selected", () => {
    it("should show a search field with the placeholder", () => {
      renderSelector(null);

      const input = container.querySelector<HTMLInputElement>(
        'input[role="combobox"]'
      );

      expect(input).not.toBeNull();
      expect(input?.placeholder).toBe("Category");
    });
  });

  describe("when the user opens the options", () => {
    it("should show a badge for each category", async () => {
      renderSelector(null);

      const options = await openOptions();

      expect(options.map((option) => option.textContent)).toEqual([
        "Other",
        "Rollup",
      ]);
      expect(options.every((option) => option.querySelector("svg"))).toBe(true);
    });
  });

  describe("when the user types in the search field", () => {
    it("should show only the categories that match", async () => {
      renderSelector(null);

      const input = container.querySelector<HTMLInputElement>(
        'input[role="combobox"]'
      );

      await act(async () => {
        if (!input) return;

        input.focus();
        const setValue = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value"
        )?.set;
        setValue?.call(input, "roll");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      const options = [
        ...document.querySelectorAll<HTMLElement>('[role="option"]'),
      ];

      expect(options.map((option) => option.textContent)).toEqual(["Rollup"]);
    });
  });

  describe("when the user selects a category", () => {
    it("should give the option of the category", async () => {
      const onChange = renderSelector(null);

      const options = await openOptions();

      await act(async () => {
        const option = options[1];

        for (const type of [
          "pointerdown",
          "mousedown",
          "pointerup",
          "mouseup",
        ]) {
          option?.dispatchEvent(
            new MouseEvent(type, { bubbles: true, button: 0 })
          );
        }
        option?.click();
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(onChange).toHaveBeenCalledWith(CATEGORY_OPTIONS[1]);
    });
  });

  describe("when a category is selected", () => {
    it("should show the badge of the category in place of the search field", () => {
      renderSelector(CATEGORY_OPTIONS[1] as CategorySelectorOption);

      expect(container.querySelector('input[role="combobox"]')).toBeNull();
      expect(container.textContent).toContain("Rollup");
    });
  });
});

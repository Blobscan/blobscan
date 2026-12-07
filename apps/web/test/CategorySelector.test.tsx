// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CATEGORY_OPTIONS,
  CategorySelector,
} from "~/components/Selectors/CategorySelector";
import type { CategorySelectorOption } from "~/components/Selectors/CategorySelector";
import {
  getOptions,
  openOptions,
  selectOption,
  typeInSearchField,
} from "./helpers/select-options";

let unmount: (() => void) | undefined;

function renderSelector(
  selected: CategorySelectorOption | null,
  onChange = vi.fn()
) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(<CategorySelector selected={selected} onChange={onChange} />);
  });

  unmount = () => {
    act(() => root.unmount());
    container.remove();
  };

  return { container, onChange };
}

function getToggle(container: HTMLElement) {
  return [...container.querySelectorAll("button")].find((button) =>
    button.querySelector("svg")
  );
}

function getSearchField(container: HTMLElement) {
  return container.querySelector<HTMLInputElement>('input[role="combobox"]');
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
  vi.unstubAllGlobals();
});

describe("CategorySelector", () => {
  describe("when no category is selected", () => {
    it("should show a search field with the placeholder", () => {
      const { container } = renderSelector(null);

      expect(getSearchField(container)?.placeholder).toBe("Category");
    });
  });

  describe("when the user opens the options", () => {
    it("should show a badge for each category", async () => {
      const { container } = renderSelector(null);

      await openOptions(getToggle(container));

      const options = getOptions();

      expect(options.map((option) => option.textContent)).toEqual([
        "Other",
        "Rollup",
      ]);
      expect(options.every((option) => option.querySelector("svg"))).toBe(true);
    });
  });

  describe("when the user types in the search field", () => {
    it("should show only the categories that match", async () => {
      const { container } = renderSelector(null);

      await typeInSearchField(getSearchField(container), "roll");

      expect(getOptions().map((option) => option.textContent)).toEqual([
        "Rollup",
      ]);
    });
  });

  describe("when the user selects a category", () => {
    it("should call onChange with the option of the category", async () => {
      const { container, onChange } = renderSelector(null);

      await openOptions(getToggle(container));
      await selectOption(getOptions()[1]);

      expect(onChange).toHaveBeenCalledWith(CATEGORY_OPTIONS[1]);
    });
  });

  describe("when a category is selected", () => {
    it("should show the badge of the category in place of the search field", () => {
      const { container } = renderSelector(
        CATEGORY_OPTIONS[1] as CategorySelectorOption
      );

      expect(getSearchField(container)).toBeNull();
      expect(container.textContent).toContain("Rollup");
    });
  });
});

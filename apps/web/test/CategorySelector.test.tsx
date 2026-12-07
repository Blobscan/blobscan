// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CATEGORY_OPTIONS,
  CategorySelector,
} from "~/components/Selectors/CategorySelector";
import type { CategorySelectorOption } from "~/components/Selectors/CategorySelector";
import type { Category } from "~/types";
import { renderInDocument } from "./helpers/render";
import {
  getComboboxToggle,
  getOptions,
  getSearchField,
  openOptions,
  selectOption,
  typeInSearchField,
} from "./helpers/select-options";

let unmount: (() => void) | undefined;

function renderSelector(
  selected: CategorySelectorOption | null,
  onChange = vi.fn()
) {
  const rendered = renderInDocument(
    <CategorySelector selected={selected} onChange={onChange} />
  );

  unmount = rendered.unmount;

  return { container: rendered.container, onChange };
}

function getCategoryOption(category: Category) {
  const option = CATEGORY_OPTIONS.find((o) => o.value === category);

  if (!option) {
    throw new Error(`No option for the "${category}" category`);
  }

  return option;
}

function findOptionByText(text: string) {
  return getOptions().find((option) => option.textContent === text);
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
    it("should show a badge for each category in alphabetical order", async () => {
      const { container } = renderSelector(null);

      await openOptions(getComboboxToggle(container));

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

      await openOptions(getComboboxToggle(container));
      await selectOption(findOptionByText("Rollup"));

      expect(onChange).toHaveBeenCalledWith(getCategoryOption("rollup"));
    });
  });

  describe("when a category is selected", () => {
    it("should show the badge of the category in place of the search field", () => {
      const { container } = renderSelector(getCategoryOption("rollup"));

      expect(getSearchField(container)).toBeNull();
      expect(container.textContent).toContain("Rollup");
    });

    describe("when the user clicks the clear button", () => {
      it("should call onChange with no category", async () => {
        const { container, onChange } = renderSelector(
          getCategoryOption("rollup")
        );

        const clearButton = container.querySelector<HTMLElement>(
          '[aria-label="Clear all"]'
        );

        expect(clearButton).not.toBeNull();

        await act(async () => {
          clearButton?.click();
        });

        expect(onChange).toHaveBeenCalledWith(null);
      });
    });
  });
});

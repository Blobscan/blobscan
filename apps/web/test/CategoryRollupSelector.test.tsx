// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CATEGORY_OPTIONS,
  CategoryRollupSelector,
  ROLLUP_OPTIONS,
} from "~/components/Selectors/CategoryRollupSelector";
import type {
  CategorySelectorOption,
  RollupSelectorOption,
} from "~/components/Selectors/CategoryRollupSelector";
import type { Category, Rollup } from "~/types";
import { renderInDocument } from "./helpers/render";
import {
  getComboboxToggle,
  getOptions,
  getSearchField,
  openOptions,
  selectOption,
  typeInSearchField,
} from "./helpers/select-options";

// The rollup icons are SVG files that the tests cannot load. The badge
// shows only the name of the rollup.
vi.mock("~/components/Badges/RollupBadge", async () => {
  const { ROLLUP_DEFINITIONS } = await import("@blobscan/rollups");

  return {
    RollupBadge: ({ rollup }: { rollup: keyof typeof ROLLUP_DEFINITIONS }) => (
      <span>{ROLLUP_DEFINITIONS[rollup].name}</span>
    ),
  };
});

// The network of the tests has all the rollups.
vi.mock("~/hooks/useRollupRegistry", () => ({
  useRollupRegistry: () => ({ hasRollup: () => true }),
}));

let unmount: (() => void) | undefined;

function renderSelector(
  category: CategorySelectorOption | null = null,
  rollups: RollupSelectorOption[] = [],
  onChange = vi.fn()
) {
  const rendered = renderInDocument(
    <CategoryRollupSelector
      category={category}
      rollups={rollups}
      onChange={onChange}
    />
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

function getRollupOption(rollup: Rollup) {
  const option = ROLLUP_OPTIONS.find((o) => o.value === rollup);

  if (!option) {
    throw new Error(`No option for the "${rollup}" rollup`);
  }

  return option;
}

function findOptionByText(text: string) {
  return getOptions().find((option) => option.textContent === text);
}

function getGroupHeadings() {
  return [...document.querySelectorAll<HTMLElement>('[role="group"]')].map(
    (group) =>
      document.getElementById(group.getAttribute("aria-labelledby") ?? "")
        ?.textContent
  );
}

function getGroupOptions(heading: string) {
  const group = [
    ...document.querySelectorAll<HTMLElement>('[role="group"]'),
  ].find(
    (g) =>
      document.getElementById(g.getAttribute("aria-labelledby") ?? "")
        ?.textContent === heading
  );

  return [
    ...(group?.querySelectorAll<HTMLElement>('[role="option"]') ?? []),
  ].map((option) => option.textContent);
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
  vi.unstubAllGlobals();
});

describe("CategoryRollupSelector", () => {
  describe("when nothing is selected", () => {
    it("should show a search field with the placeholder", () => {
      const { container } = renderSelector();

      expect(getSearchField(container)?.placeholder).toBe("Category or rollup");
    });
  });

  describe("when the user opens the options", () => {
    it("should show the categories first and then the rollups", async () => {
      const { container } = renderSelector();

      await openOptions(getComboboxToggle(container));

      expect(getGroupHeadings()).toEqual(["Categories", "Rollups"]);
      expect(getGroupOptions("Categories")).toEqual(["Other", "Rollup"]);
      expect(getGroupOptions("Rollups")).toEqual(
        expect.arrayContaining(["Base", "Optimism"])
      );
    });
  });

  describe("when the user types a text that matches categories and rollups", () => {
    it("should show the matching options of the two groups", async () => {
      const { container } = renderSelector();

      await typeInSearchField(getSearchField(container), "ro");

      expect(getGroupHeadings()).toEqual(["Categories", "Rollups"]);
      expect(getGroupOptions("Categories")).toEqual(["Rollup"]);
      expect(getGroupOptions("Rollups")).toContain("Robinhood Chain");
    });
  });

  describe("when the user types the name of a rollup", () => {
    it("should show only the rollup", async () => {
      const { container } = renderSelector();

      await typeInSearchField(getSearchField(container), "optimism");

      expect(getGroupHeadings()).toEqual(["Rollups"]);
      expect(getGroupOptions("Rollups")).toEqual(["Optimism"]);
    });
  });

  describe("when a category is selected and the user selects a rollup", () => {
    it("should call onChange with the category and the rollup", async () => {
      const { container, onChange } = renderSelector(
        getCategoryOption("rollup")
      );

      await typeInSearchField(getSearchField(container), "base");
      await selectOption(findOptionByText("Base"));

      expect(onChange).toHaveBeenCalledWith({
        category: getCategoryOption("rollup"),
        rollups: [getRollupOption("base")],
      });
    });
  });

  describe("when a category is selected and the user selects the other category", () => {
    it("should call onChange with the new category in place of the old one", async () => {
      const { container, onChange } = renderSelector(
        getCategoryOption("rollup"),
        [getRollupOption("base")]
      );

      await typeInSearchField(getSearchField(container), "oth");
      await selectOption(findOptionByText("Other"));

      expect(onChange).toHaveBeenCalledWith({
        category: getCategoryOption("other"),
        rollups: [getRollupOption("base")],
      });
    });
  });

  describe("when a category and rollups are selected", () => {
    it("should show the badges of the category and the rollups", () => {
      const { container } = renderSelector(getCategoryOption("rollup"), [
        getRollupOption("base"),
        getRollupOption("optimism"),
      ]);

      const badges = [...container.querySelectorAll("button")]
        .map((button) => button.textContent)
        .filter(Boolean);

      expect(badges).toEqual(["Rollup", "Base", "Optimism"]);
    });

    describe("when the user clicks the clear button", () => {
      it("should call onChange with no category and no rollups", async () => {
        const { container, onChange } = renderSelector(
          getCategoryOption("rollup"),
          [getRollupOption("base")]
        );

        const clearButton = container.querySelector<HTMLElement>(
          '[aria-label="Clear all"]'
        );

        expect(clearButton).not.toBeNull();

        await act(async () => {
          clearButton?.click();
        });

        expect(onChange).toHaveBeenCalledWith({ category: null, rollups: [] });
      });
    });
  });
});

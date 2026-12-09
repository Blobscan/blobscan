// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { RankingCategorySelector } from "~/components/Selectors/RankingCategorySelector";
import type { RankingCategory } from "~/schemas/rankings";
import { renderInDocument } from "./helpers/render";
import {
  getOptions,
  openOptions,
  selectOption,
} from "./helpers/select-options";

let unmount: (() => void) | undefined;

function renderSelector(selected: RankingCategory = "rollup") {
  const onChange = vi.fn();
  const rendered = renderInDocument(
    <RankingCategorySelector selected={selected} onChange={onChange} />
  );

  unmount = rendered.unmount;

  return { onChange, button: rendered.container.querySelector("button") };
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("RankingCategorySelector", () => {
  describe("when the selector renders", () => {
    it("should show the selected category", () => {
      const { button } = renderSelector("other");

      expect(button?.textContent).toBe("Other");
    });
  });

  describe("when the user opens the options", () => {
    it("should offer the categories of the app", async () => {
      const { button } = renderSelector();

      await openOptions(button);

      expect(getOptions().map((option) => option.textContent)).toEqual([
        "Other",
        "Rollup",
      ]);
    });
  });

  describe("when the user selects a category", () => {
    it("should give that category", async () => {
      const { button, onChange } = renderSelector();

      await openOptions(button);
      await selectOption(
        getOptions().find((option) => option.textContent === "Other")
      );

      expect(onChange).toHaveBeenCalledWith("other");
    });
  });
});

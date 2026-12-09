// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { RankingTimeFrameSelector } from "~/components/Selectors/RankingTimeFrameSelector";
import type { RankingTimeFrame } from "~/schemas/rankings";
import { renderInDocument } from "./helpers/render";
import {
  getOptions,
  openOptions,
  selectOption,
} from "./helpers/select-options";

let unmount: (() => void) | undefined;

function renderSelector(selected: RankingTimeFrame = "1d") {
  const onChange = vi.fn();
  const rendered = renderInDocument(
    <RankingTimeFrameSelector selected={selected} onChange={onChange} />
  );

  unmount = rendered.unmount;

  return { onChange, button: rendered.container.querySelector("button") };
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("RankingTimeFrameSelector", () => {
  describe("when the selector renders", () => {
    it("should show the label of the selected window", () => {
      const { button } = renderSelector("7d");

      expect(button?.textContent).toBe("7D");
    });
  });

  describe("when the user opens the options", () => {
    it("should offer only the three windows of the rankings", async () => {
      const { button } = renderSelector();

      await openOptions(button);

      expect(getOptions().map((option) => option.textContent)).toEqual([
        "24H",
        "7D",
        "1M",
      ]);
    });
  });

  describe("when the user selects a window", () => {
    it("should give the time frame of that window", async () => {
      const { button, onChange } = renderSelector();

      await openOptions(button);
      await selectOption(
        getOptions().find((option) => option.textContent === "1M")
      );

      expect(onChange).toHaveBeenCalledWith("30d");
    });
  });
});

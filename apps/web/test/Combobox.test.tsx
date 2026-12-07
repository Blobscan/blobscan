// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { Combobox } from "~/components/Selects";
import type { SelectOption } from "~/components/Selects";
import { renderInDocument } from "./helpers/render";
import {
  getOptions,
  getSearchField,
  typeInSearchField,
} from "./helpers/select-options";

// The value of each option is not a part of its search text, so the tests
// can tell a search by value from a search by search text.
const OPTIONS: SelectOption<string>[] = [
  { value: "zksync", label: "Era", searchText: "Era" },
  { value: "op", label: "OP Mainnet", searchText: "Optimism" },
];

let unmount: (() => void) | undefined;

function renderCombobox() {
  const rendered = renderInDocument(
    <Combobox
      options={OPTIONS}
      selected={null}
      nullable
      onChange={vi.fn()}
      placeholder="Rollup"
    />
  );

  unmount = rendered.unmount;

  return getSearchField(rendered.container);
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
  vi.unstubAllGlobals();
});

describe("Combobox", () => {
  describe("when the user types a word of the search text of an option", () => {
    it("should show the option", async () => {
      await typeInSearchField(renderCombobox(), "optim");

      expect(getOptions().map((option) => option.textContent)).toEqual([
        "OP Mainnet",
      ]);
    });
  });

  describe("when the user types a part of the value of an option", () => {
    it("should show the option", async () => {
      await typeInSearchField(renderCombobox(), "zks");

      expect(getOptions().map((option) => option.textContent)).toEqual(["Era"]);
    });
  });

  describe("when the user types only spaces", () => {
    it("should show all the options", async () => {
      await typeInSearchField(renderCombobox(), "   ");

      expect(getOptions().map((option) => option.textContent)).toEqual([
        "Era",
        "OP Mainnet",
      ]);
    });
  });

  describe("when no option matches the text", () => {
    it("should show that there are no results", async () => {
      await typeInSearchField(renderCombobox(), "zzz");

      expect(getOptions()).toEqual([]);
      expect(document.body.textContent).toContain("No results");
    });
  });
});

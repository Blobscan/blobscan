// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { Combobox } from "~/components/Selects";
import type { SelectOption } from "~/components/Selects";
import { renderInDocument } from "./helpers/render";
import {
  getComboboxToggle,
  getOptions,
  getSearchField,
  openOptions,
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

  describe("when the options have groups", () => {
    const GROUPED_OPTIONS: SelectOption<string>[] = [
      { value: "other", label: "Other", group: "Categories" },
      {
        value: "op",
        label: "OP Mainnet",
        searchText: "Optimism",
        group: "Rollups",
      },
      { value: "base", label: "Base", searchText: "Base", group: "Rollups" },
    ];

    function renderGroupedCombobox() {
      const rendered = renderInDocument(
        <Combobox
          options={GROUPED_OPTIONS}
          selected={[]}
          multiple
          onChange={vi.fn()}
        />
      );

      unmount = rendered.unmount;

      return rendered.container;
    }

    function getGroups() {
      return [...document.querySelectorAll<HTMLElement>('[role="group"]')].map(
        (group) => ({
          heading: document.getElementById(
            group.getAttribute("aria-labelledby") ?? ""
          )?.textContent,
          options: [
            ...group.querySelectorAll<HTMLElement>('[role="option"]'),
          ].map((option) => option.textContent),
        })
      );
    }

    it("should show each group with its heading, in the order of the options", async () => {
      await openOptions(getComboboxToggle(renderGroupedCombobox()));

      expect(getGroups()).toEqual([
        { heading: "Categories", options: ["Other"] },
        { heading: "Rollups", options: ["OP Mainnet", "Base"] },
      ]);
    });

    describe("when the search text matches options of one group only", () => {
      it("should not show the other group", async () => {
        await typeInSearchField(
          getSearchField(renderGroupedCombobox()),
          "base"
        );

        expect(getGroups()).toEqual([
          { heading: "Rollups", options: ["Base"] },
        ]);
      });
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

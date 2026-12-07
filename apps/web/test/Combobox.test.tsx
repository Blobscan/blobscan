// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Combobox } from "~/components/Selects";
import type { SelectOption } from "~/components/Selects";
import { getOptions, typeInSearchField } from "./helpers/select-options";

const OPTIONS: SelectOption<string>[] = [
  { value: "arb", label: "Arbitrum One", searchText: "Arbitrum One" },
  { value: "op", label: "OP Mainnet", searchText: "Optimism" },
];

let unmount: (() => void) | undefined;

function renderCombobox() {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(
      <Combobox
        options={OPTIONS}
        selected={null}
        nullable
        onChange={vi.fn()}
        placeholder="Rollup"
      />
    );
  });

  unmount = () => {
    act(() => root.unmount());
    container.remove();
  };

  return container.querySelector<HTMLInputElement>('input[role="combobox"]');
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
      await typeInSearchField(renderCombobox(), "arb");

      expect(getOptions().map((option) => option.textContent)).toEqual([
        "Arbitrum One",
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

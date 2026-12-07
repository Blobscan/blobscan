// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Listbox } from "~/components/Selects";
import { OptionLayout } from "~/components/Selects/SelectLayout";
import type { SelectOption } from "~/components/Selects/SelectLayout";

const OPTIONS: readonly SelectOption<string>[] = [
  { value: "1d", label: "1 day" },
  { value: "7d", label: "7 days" },
];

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

function classes(element: Element | null | undefined) {
  return (element?.getAttribute("class") ?? "").split(/\s+/);
}

function renderOption(props: { selected?: boolean; focused?: boolean }) {
  act(() => {
    root.render(
      <OptionLayout option={OPTIONS[0] as SelectOption<string>} {...props} />
    );
  });

  return container.firstElementChild;
}

async function openListbox() {
  act(() => {
    root.render(
      <Listbox
        options={OPTIONS}
        selected={OPTIONS[0] as SelectOption<string>}
        onChange={vi.fn()}
      />
    );
  });

  const button = container.querySelector("button");

  await act(async () => {
    button?.dispatchEvent(
      new MouseEvent("mousedown", { bubbles: true, button: 0 })
    );
    button?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("SelectLayout", () => {
  describe("when the user opens a select", () => {
    it("should show the options in a popover card", async () => {
      await openListbox();

      const listbox = document.querySelector('[role="listbox"]');

      expect(listbox).not.toBeNull();
      expect(classes(listbox?.parentElement)).toEqual(
        expect.arrayContaining([
          "border-t-[3px]",
          "bg-surface-light",
          "p-1",
          "max-h-60",
        ])
      );
    });

    it("should make the options panel at least as wide as the select and wide enough for the options", async () => {
      await openListbox();

      const panel = document.querySelector('[role="listbox"]')?.parentElement;

      expect(classes(panel)).toEqual(
        expect.arrayContaining(["min-w-full", "w-max"])
      );
      expect(classes(panel)).not.toContain("w-full");
    });
  });
});

describe("OptionLayout", () => {
  describe("when the option has the focus", () => {
    it("should use a neutral overlay, not the control color", () => {
      const option = renderOption({ focused: true });

      expect(classes(option)).toEqual(
        expect.arrayContaining(["bg-black/5", "dark:bg-white/10"])
      );
      expect(classes(option).join(" ")).not.toContain("controlActive");
    });
  });

  describe("when the option does not have the focus", () => {
    it("should not have a background", () => {
      const option = renderOption({});

      expect(classes(option)).not.toContain("bg-black/5");
    });
  });

  describe("when the option is selected", () => {
    it("should show a check mark and keep the full text color", () => {
      const option = renderOption({ selected: true });

      expect(option?.querySelector("svg")).not.toBeNull();
      expect(classes(option?.firstElementChild)).toContain("font-medium");
      expect(classes(option?.firstElementChild)).not.toContain("opacity-50");
    });
  });

  describe("when the option is not selected", () => {
    it("should not show a check mark", () => {
      const option = renderOption({});

      expect(option?.querySelector("svg")).toBeNull();
    });
  });
});

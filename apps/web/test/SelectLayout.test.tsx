// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { Combobox, Listbox } from "~/components/Selects";
import {
  getOptionsPanelPosition,
  OPTIONS_PANEL_MAX_HEIGHT,
} from "~/components/Selects/SelectLayout";
import type { SelectOption } from "~/components/Selects/SelectLayout";

const ONE_DAY: SelectOption<string> = { value: "1d", label: "1 day" };
const SEVEN_DAYS: SelectOption<string> = { value: "7d", label: "7 days" };
const OPTIONS = [ONE_DAY, SEVEN_DAYS];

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
  vi.restoreAllMocks();
});

afterAll(() => {
  container.remove();
});

function classes(element: Element | null | undefined) {
  return (element?.getAttribute("class") ?? "").split(/\s+/);
}

async function click(element: Element | null | undefined) {
  await act(async () => {
    element?.dispatchEvent(
      new MouseEvent("mousedown", { bubbles: true, button: 0 })
    );
    (element as HTMLElement | null | undefined)?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function openListbox() {
  act(() => {
    root.render(
      <Listbox options={OPTIONS} selected={ONE_DAY} onChange={vi.fn()} />
    );
  });

  await click(container.querySelector("button"));

  const listbox = document.querySelector('[role="listbox"]');
  const rows = [...document.querySelectorAll('[role="option"]')].map(
    (option) => option.firstElementChild
  );

  return { listbox, panel: listbox?.parentElement, rows };
}

async function openCombobox(options: readonly SelectOption<string>[]) {
  act(() => {
    root.render(
      <Combobox options={options} selected={null} nullable onChange={vi.fn()} />
    );
  });

  await click(container.querySelector('button[aria-haspopup="listbox"]'));

  return document.querySelector('[role="listbox"]');
}

describe("SelectLayout", () => {
  describe("when the user opens a select", () => {
    it("should show the options in a popover card", async () => {
      const { listbox, panel } = await openListbox();

      expect(listbox).not.toBeNull();
      expect(classes(panel)).toEqual(
        expect.arrayContaining(["border-t-[3px]", "bg-surface-light", "p-1"])
      );
    });

    it("should open the options panel above a select at the bottom of the window", async () => {
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
        top: window.innerHeight - 40,
        bottom: window.innerHeight - 4,
      } as DOMRect);
      vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(
        152
      );

      const { panel } = await openListbox();

      expect(panel?.getAttribute("data-placement")).toBe("top");
      expect(classes(panel)).toEqual(
        expect.arrayContaining(["bottom-full", "mb-1"])
      );
      expect(classes(panel)).not.toContain("mt-1");
    });

    it("should open the options panel below a select with space under it", async () => {
      const { panel } = await openListbox();

      expect(panel?.getAttribute("data-placement")).toBe("bottom");
      expect(classes(panel)).toContain("mt-1");
    });

    it("should make the options panel at least as wide as the select, wide enough for the options, and not wider than 20rem", async () => {
      const { panel } = await openListbox();

      expect(classes(panel)).toEqual(
        expect.arrayContaining(["min-w-full", "w-max", "max-w-xs"])
      );
    });

    it("should not show a focus outline on the options list", async () => {
      const { listbox } = await openListbox();

      expect(classes(listbox)).toContain("focus:outline-none");
    });
  });

  describe("when the user opens a combobox", () => {
    it("should not show a focus outline on the options list", async () => {
      const listbox = await openCombobox(OPTIONS);

      expect(listbox).not.toBeNull();
      expect(classes(listbox)).toContain("focus:outline-none");
    });

    describe("when no option agrees with the search", () => {
      it("should show the no results text in the hint color", async () => {
        const listbox = await openCombobox([]);

        const noResults = listbox?.firstElementChild;

        expect(noResults?.textContent).toBe("No results");
        expect(classes(noResults)).toEqual(
          expect.arrayContaining(["text-hint-light", "dark:text-hint-dark"])
        );
      });
    });
  });

  describe("when the options panel is open", () => {
    it("should show the active option with a neutral overlay", async () => {
      const { rows } = await openListbox();

      expect(classes(rows[0])).toEqual(
        expect.arrayContaining(["bg-black/5", "dark:bg-white/10"])
      );
    });

    it("should show the other options without a background", async () => {
      const { rows } = await openListbox();

      expect(classes(rows[1])).not.toContain("bg-black/5");
      expect(classes(rows[1])).toEqual(
        expect.arrayContaining(["hover:bg-black/5", "dark:hover:bg-white/10"])
      );
    });

    it("should show the selected option in medium weight with an accent check mark", async () => {
      const { rows } = await openListbox();

      expect(classes(rows[0]?.firstElementChild)).toContain("font-medium");
      expect(classes(rows[0]?.querySelector("svg"))).toEqual(
        expect.arrayContaining(["text-accent-light", "dark:text-accent-dark"])
      );
    });

    it("should show the options that are not selected without a check mark", async () => {
      const { rows } = await openListbox();

      expect(rows[1]?.querySelector("svg")).toBeNull();
      expect(classes(rows[1]?.firstElementChild)).not.toContain("font-medium");
    });
  });
});

describe("getOptionsPanelPosition", () => {
  const VIEWPORT_HEIGHT = 900;

  describe("when the panel fits below the select", () => {
    it("should open the panel below the select with the full height", () => {
      expect(
        getOptionsPanelPosition({
          selectTop: 100,
          selectBottom: 136,
          panelHeight: 200,
          viewportHeight: VIEWPORT_HEIGHT,
        })
      ).toEqual({ placement: "bottom", maxHeight: OPTIONS_PANEL_MAX_HEIGHT });
    });
  });

  describe("when the panel does not fit below the select and there is more space above", () => {
    it("should open the panel above the select", () => {
      expect(
        getOptionsPanelPosition({
          selectTop: 800,
          selectBottom: 836,
          panelHeight: 152,
          viewportHeight: VIEWPORT_HEIGHT,
        })
      ).toEqual({ placement: "top", maxHeight: OPTIONS_PANEL_MAX_HEIGHT });
    });
  });

  describe("when the panel does not fit below the select and there is less space above", () => {
    it("should keep the panel below the select", () => {
      expect(
        getOptionsPanelPosition({
          selectTop: 40,
          selectBottom: 76,
          panelHeight: 1000,
          viewportHeight: 300,
        }).placement
      ).toBe("bottom");
    });
  });

  describe("when the space on the side of the panel is smaller than the panel", () => {
    it("should limit the height of the panel to that space", () => {
      expect(
        getOptionsPanelPosition({
          selectTop: 150,
          selectBottom: 186,
          panelHeight: 1000,
          viewportHeight: 300,
        })
      ).toEqual({ placement: "top", maxHeight: 138 });
    });
  });

  describe("when the panel is higher than the largest height", () => {
    it("should use the largest height to find the side", () => {
      expect(
        getOptionsPanelPosition({
          selectTop: 400,
          selectBottom: 436,
          panelHeight: 4000,
          viewportHeight: VIEWPORT_HEIGHT,
        })
      ).toEqual({ placement: "bottom", maxHeight: OPTIONS_PANEL_MAX_HEIGHT });
    });
  });
});

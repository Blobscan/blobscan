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

/**
 * Sets the size and the place of the select and of its options panel, in
 * px. happy-dom has no layout, so the tests give these values.
 */
function mockLayout({
  select,
  panel = {},
}: {
  select: { top: number; bottom: number; left?: number; right?: number };
  panel?: { width?: number; height?: number; border?: number };
}) {
  const { left = 100, right = 300 } = select;
  const { width = 150, height = 152, border = 4 } = panel;

  const rect = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockReturnValue({ ...select, left, right } as DOMRect);

  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(width);
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(
    height - border
  );
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(
    height - border
  );
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(
    height
  );

  return rect;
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

  describe("when the select is at the bottom of the window", () => {
    it("should open the options panel above the select", async () => {
      mockLayout({
        select: {
          top: window.innerHeight - 40,
          bottom: window.innerHeight - 4,
        },
      });

      const { panel } = await openListbox();

      expect(panel?.getAttribute("data-placement")).toBe("top");
      expect(classes(panel)).toEqual(
        expect.arrayContaining(["bottom-full", "mb-1"])
      );
      expect(classes(panel)).not.toContain("mt-1");
    });
  });

  describe("when the select has space under it", () => {
    it("should open the options panel below the select with the largest height", async () => {
      mockLayout({ select: { top: 100, bottom: 136 } });

      const { panel } = await openListbox();

      expect(panel?.getAttribute("data-placement")).toBe("bottom");
      expect(classes(panel)).toContain("mt-1");
      expect(panel?.style.maxHeight).toBe("240px");
    });
  });

  describe("when the panel does not fit on either side of the select", () => {
    it("should limit the height of the panel to the larger space", async () => {
      const top = window.innerHeight - 150;

      mockLayout({
        select: { top, bottom: top + 36 },
        panel: { height: 1000 },
      });

      const { panel } = await openListbox();

      // The space below is 150 - 36 - 4 - 8 = 102 px. The space above is
      // larger, so the panel opens above with the largest height.
      expect(panel?.getAttribute("data-placement")).toBe("top");
      expect(panel?.style.maxHeight).toBe("240px");
    });
  });

  describe("when the space on the side of the panel is smaller than the largest height", () => {
    it("should limit the height of the panel to that space", async () => {
      mockLayout({
        select: { top: 150, bottom: 186 },
        panel: { height: 1000 },
      });

      const { panel } = await openListbox();

      const spaceBelow = window.innerHeight - 186 - 4 - 8;
      const spaceAbove = 150 - 4 - 8;

      expect(panel?.style.maxHeight).toBe(
        `${Math.min(240, Math.max(spaceBelow, spaceAbove))}px`
      );
    });
  });

  describe("when the panel just fits below the select without its border", () => {
    it("should include the border in the height and open the panel above", async () => {
      const height = 152;
      // The space below is 1 px larger than the panel without its 4 px border.
      const bottom = window.innerHeight - 4 - 8 - (height - 4) - 1;

      mockLayout({
        select: { top: bottom - 36, bottom },
        panel: { height, border: 4 },
      });

      const { panel } = await openListbox();

      expect(panel?.getAttribute("data-placement")).toBe("top");
    });
  });

  describe("when the select is partly outside the window", () => {
    it("should keep a height of one option row", async () => {
      mockLayout({ select: { top: -30, bottom: window.innerHeight + 30 } });

      const { panel } = await openListbox();

      expect(panel?.style.maxHeight).toBe("40px");
    });
  });

  describe("when the panel does not fit on the right of the select", () => {
    it("should end the panel at the right edge of the select", async () => {
      mockLayout({
        select: {
          top: 100,
          bottom: 136,
          left: window.innerWidth - 120,
          right: window.innerWidth - 20,
        },
        panel: { width: 200 },
      });

      const { panel } = await openListbox();

      expect(panel?.getAttribute("data-align")).toBe("right");
      expect(classes(panel)).toContain("right-0");
      expect(classes(panel)).not.toContain("left-0");
    });
  });

  describe("when the panel fits on the right of the select", () => {
    it("should start the panel at the left edge of the select", async () => {
      mockLayout({ select: { top: 100, bottom: 136 } });

      const { panel } = await openListbox();

      expect(panel?.getAttribute("data-align")).toBe("left");
      expect(classes(panel)).toContain("left-0");
    });
  });

  describe("when the window changes size while the panel is open", () => {
    it("should find the position of the panel again", async () => {
      const rect = mockLayout({ select: { top: 100, bottom: 136 } });

      const { panel } = await openListbox();

      expect(panel?.getAttribute("data-placement")).toBe("bottom");

      rect.mockReturnValue({
        top: window.innerHeight - 40,
        bottom: window.innerHeight - 4,
        left: 100,
        right: 300,
      } as DOMRect);

      await act(async () => {
        window.dispatchEvent(new Event("resize"));
      });

      expect(panel?.getAttribute("data-placement")).toBe("top");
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

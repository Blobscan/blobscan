// @vitest-environment happy-dom
import { Globals } from "@react-spring/web";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SidebarNavigationMenu } from "../src/components/SidebarNavigationMenu";
import { ExpandableTableRow } from "../src/components/Table/TableRow";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("~/providers/Env", () => ({
  useEnv: () => ({ env: { PUBLIC_NETWORK_NAME: "mainnet" } }),
}));
vi.mock("~/components/ThemeModeButton", () => ({
  ThemeModeButton: () => null,
}));
vi.mock("../src/components/ThemeModeButton", () => ({
  ThemeModeButton: () => null,
}));

const container = document.createElement("div");
document.body.appendChild(container);
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Globals.assign({ skipAnimation: true });
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  Globals.assign({ skipAnimation: false });
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function render(element: JSX.Element) {
  act(() => {
    root.render(element);
  });
}

function nestedButtons() {
  return container.querySelectorAll("button button");
}

function findButton(text: string) {
  const button = Array.from(container.querySelectorAll("button")).find((b) =>
    b.textContent?.includes(text)
  );

  if (!button) {
    throw new Error(`No button contains "${text}"`);
  }

  return button;
}

function rotation(button: Element) {
  const rotated = button.querySelector<HTMLElement>("[style]");

  return rotated?.style.transform ?? "";
}

// react-spring applies a value on the next animation frame.
async function click(button: HTMLButtonElement) {
  await act(async () => {
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

// react-spring writes "none" when the rotation is 0.
const NOT_ROTATED = "none";

describe("SidebarNavigationMenu", () => {
  describe("when the menu renders an expandable navigation item", () => {
    it("should not put a button in a button", () => {
      render(<SidebarNavigationMenu />);

      expect(findButton("Blockchain")).toBeDefined();
      expect(nestedButtons()).toHaveLength(0);
    });

    it("should expand and collapse the item when the user clicks it", async () => {
      render(<SidebarNavigationMenu />);

      const button = findButton("Blockchain");

      expect(button.className).not.toContain("border ");
      expect(rotation(button)).toBe(NOT_ROTATED);

      await click(button);

      expect(button.className).toContain("border ");
      expect(rotation(button)).toBe("rotate(90deg)");

      await click(button);

      expect(button.className).not.toContain("border ");
      expect(rotation(button)).toBe(NOT_ROTATED);
    });

    it("should keep the label as the accessible name of the button", () => {
      render(<SidebarNavigationMenu />);

      expect(findButton("Blockchain").textContent?.trim()).toBe("Blockchain");
    });
  });
});

describe("ExpandableTableRow", () => {
  function renderRow() {
    render(
      <table>
        <tbody>
          <ExpandableTableRow expandItem={<div>Details</div>}>
            <td>Row</td>
          </ExpandableTableRow>
        </tbody>
      </table>
    );
  }

  describe("when the row has an expandable item", () => {
    it("should render one button that is not in another button", () => {
      renderRow();

      expect(container.querySelectorAll("button")).toHaveLength(1);
      expect(nestedButtons()).toHaveLength(0);
    });

    it("should rotate the chevron when the user clicks the button", async () => {
      renderRow();

      const button = container.querySelector("button") as HTMLButtonElement;
      const cell = button.closest("td") as HTMLTableCellElement;

      expect(rotation(cell)).toBe(NOT_ROTATED);

      await click(button);

      expect(rotation(cell)).toBe("rotate(90deg)");
    });
  });
});

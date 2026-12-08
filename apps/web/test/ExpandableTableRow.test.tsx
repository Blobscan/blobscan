// @vitest-environment happy-dom
import { Globals } from "@react-spring/web";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ExpandableTableRow } from "../src/components/Table/TableRow";

// react-spring writes "none" when the rotation is 0.
const NOT_ROTATED = "none";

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

function renderRow() {
  act(() => {
    root.render(
      <table>
        <tbody>
          <ExpandableTableRow expandItem={<div>Details</div>}>
            <td>Row</td>
          </ExpandableTableRow>
        </tbody>
      </table>
    );
  });
}

function rotation(element: Element) {
  const rotated = element.querySelector<HTMLElement>("[style]");

  return rotated?.style.transform ?? "";
}

// react-spring applies a value on the next animation frame.
async function click(button: HTMLButtonElement) {
  await act(async () => {
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

describe("ExpandableTableRow", () => {
  describe("when the row has an expandable item", () => {
    it("should render one button that is not in another button", () => {
      renderRow();

      expect(container.querySelectorAll("button")).toHaveLength(1);
      expect(container.querySelectorAll("button button")).toHaveLength(0);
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

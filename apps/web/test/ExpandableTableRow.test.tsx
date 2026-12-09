// @vitest-environment happy-dom
import { Globals } from "@react-spring/web";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ExpandableTableRow,
  ROW_PREVIEW_DELAY,
} from "../src/components/Table/TableRow";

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

function renderRow({ withPreview = false } = {}) {
  act(() => {
    root.render(
      <table>
        <tbody>
          <ExpandableTableRow
            expandItem={<div>Details</div>}
            previewItem={withPreview ? <div>Summary</div> : undefined}
          >
            <td>
              Row <a href="#tx">Link</a>
            </td>
          </ExpandableTableRow>
        </tbody>
      </table>
    );
  });
}

function getRow() {
  return container.querySelector("tr") as HTMLTableRowElement;
}

function getButton() {
  return container.querySelector("button") as HTMLButtonElement;
}

function getPreview() {
  return document.querySelector("[data-testid='row-preview']");
}

function rotation(element: Element) {
  const rotated = element.querySelector<HTMLElement>("[style]");

  return rotated?.style.transform ?? "";
}

function wait(ms: number) {
  return act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

// react-spring applies a value on the next animation frame.
async function click(element: HTMLElement) {
  await act(async () => {
    element.click();
  });
  await wait(50);
}

async function hover(element: HTMLElement) {
  await act(async () => {
    element.dispatchEvent(
      new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" })
    );
    element.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    // floating-ui listens to the native event on the row.
    element.dispatchEvent(new MouseEvent("mouseenter"));
  });
}

async function leave(element: HTMLElement) {
  await act(async () => {
    element.dispatchEvent(
      new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse" })
    );
    element.dispatchEvent(
      new MouseEvent("mouseout", {
        bubbles: true,
        relatedTarget: document.body,
      })
    );
    element.dispatchEvent(
      new MouseEvent("mouseleave", { relatedTarget: document.body })
    );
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

      const cell = getButton().closest("td") as HTMLTableCellElement;

      expect(rotation(cell)).toBe(NOT_ROTATED);

      await click(getButton());

      expect(rotation(cell)).toBe("rotate(90deg)");
      expect(getButton().getAttribute("aria-expanded")).toBe("true");
    });
  });

  describe("when the user clicks the row outside a link or a button", () => {
    it("should open the row", async () => {
      renderRow();

      await click(container.querySelector("td:last-child") as HTMLElement);

      expect(getRow().dataset.expanded).toBe("true");
    });

    it("should close the row on a second click", async () => {
      renderRow();
      const cell = container.querySelector("td:last-child") as HTMLElement;

      await click(cell);
      await click(cell);

      expect(getRow().dataset.expanded).toBe("false");
    });
  });

  describe("when the user clicks a link in the row", () => {
    it("should not open the row", async () => {
      renderRow();
      const link = container.querySelector("a") as HTMLAnchorElement;
      link.addEventListener("click", (event) => event.preventDefault());

      await click(link);

      expect(getRow().dataset.expanded).toBe("false");
    });
  });

  describe("when the mouse stays on a closed row with a preview", () => {
    it("should not show the preview before the delay", async () => {
      renderRow({ withPreview: true });

      await hover(getRow());
      await wait(ROW_PREVIEW_DELAY.open / 2);

      expect(getPreview()).toBeNull();
    });

    it("should show the preview after the delay", async () => {
      renderRow({ withPreview: true });

      await hover(getRow());
      await wait(ROW_PREVIEW_DELAY.open + 50);

      expect(getPreview()?.textContent).toBe("Summary");
    });

    it("should hide the preview when the mouse leaves the row", async () => {
      renderRow({ withPreview: true });

      await hover(getRow());
      await wait(ROW_PREVIEW_DELAY.open + 50);
      await leave(getRow());
      await wait(ROW_PREVIEW_DELAY.close + 50);

      expect(getPreview()).toBeNull();
    });
  });

  describe("when the row with a preview is open", () => {
    it("should not show the preview", async () => {
      renderRow({ withPreview: true });

      await click(getButton());
      await hover(getRow());
      await wait(ROW_PREVIEW_DELAY.open + 50);

      expect(getPreview()).toBeNull();
    });
  });
});

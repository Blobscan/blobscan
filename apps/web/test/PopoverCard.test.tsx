// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { describe, expect, it, vi } from "vitest";

import {
  getPopoverCardClassName,
  PopoverCard,
  PopoverMenuItemContent,
} from "~/components/PopoverCard";
import type { PopoverCardProps } from "~/components/PopoverCard";

function renderCard(props: PopoverCardProps) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  const container = document.createElement("div");
  const root = createRoot(container);

  act(() => root.render(<PopoverCard {...props} />));

  const card = container.firstElementChild as HTMLElement | null;

  act(() => root.unmount());

  return card;
}

function classes(className: string) {
  return className.split(/\s+/);
}

describe("getPopoverCardClassName", () => {
  describe("when no padding is given", () => {
    it("should use the padding for text", () => {
      expect(classes(getPopoverCardClassName())).toEqual(
        expect.arrayContaining(["px-4", "py-3"])
      );
    });
  });

  describe("when the padding is for a menu", () => {
    it("should use the small padding and keep the card look", () => {
      const menu = classes(getPopoverCardClassName("menu"));

      expect(menu).toEqual(
        expect.arrayContaining(["p-1", "border-t-[3px]", "bg-surface-light"])
      );
      expect(menu).not.toContain("px-4");
    });
  });
});

describe("PopoverCard", () => {
  describe("when it gets a class name and other props", () => {
    it("should add them to the card", () => {
      const card = renderCard({
        className: "relative",
        role: "note",
        children: "Text",
      });

      expect(classes(card?.className ?? "")).toEqual(
        expect.arrayContaining(["relative", "border-t-[3px]", "px-4"])
      );
      expect(card?.getAttribute("role")).toBe("note");
      expect(card?.textContent).toBe("Text");
    });
  });
});

describe("PopoverMenuItemContent", () => {
  function renderContent(isSelected: boolean) {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() =>
      root.render(
        <PopoverMenuItemContent
          label="Total Fees"
          description="ETH"
          isSelected={isSelected}
        />
      )
    );

    const label = container.querySelector("span");
    const check = container.querySelector("svg");
    const text = container.textContent;

    act(() => root.unmount());

    return { label, check, text };
  }

  describe("when the row is selected", () => {
    it("should show the check mark and a bold label", () => {
      const { label, check } = renderContent(true);

      expect(check?.classList.contains("invisible")).toBe(false);
      expect(label?.classList.contains("font-medium")).toBe(true);
    });
  });

  describe("when the row is not selected", () => {
    it("should hide the check mark but keep its space", () => {
      const { label, check } = renderContent(false);

      expect(check?.classList.contains("invisible")).toBe(true);
      expect(label?.classList.contains("font-medium")).toBe(false);
    });
  });

  describe("when the row has a description", () => {
    it("should show it under the label", () => {
      expect(renderContent(false).text).toBe("Total FeesETH");
    });
  });
});

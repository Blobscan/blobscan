// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PageNumberPagination } from "~/components/Rankings/PageNumberPagination";
import type { PageNumberPaginationProps } from "~/components/Rankings/PageNumberPagination";
import { renderInDocument } from "./helpers/render";

let unmount: (() => void) | undefined;

function renderPagination(props: Partial<PageNumberPaginationProps> = {}) {
  const onChange = vi.fn();
  const rendered = renderInDocument(
    <PageNumberPagination
      currentPage={1}
      totalPages={5}
      onChange={onChange}
      {...props}
    />
  );

  unmount = rendered.unmount;

  const button = (label: string) => {
    const element = rendered.container.querySelector<HTMLButtonElement>(
      `button[aria-label="${label}"]`
    );

    if (!element) {
      throw new Error(`No button has the label "${label}"`);
    }

    return element;
  };

  return {
    onChange,
    button,
    click: (label: string) => act(() => button(label).click()),
    // The page numbers and the gaps, in the order that they show.
    pages: [...rendered.container.querySelectorAll("nav > *")]
      .slice(1, -1)
      .map((element) => element.textContent),
  };
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("PageNumberPagination", () => {
  describe("when the list has few pages", () => {
    it("should show a button for each page", () => {
      const { pages } = renderPagination({ currentPage: 2, totalPages: 3 });

      expect(pages).toEqual(["1", "2", "3"]);
    });
  });

  describe("when the list has many pages", () => {
    it("should show the first page, the last page and the pages near the current page", () => {
      const { pages } = renderPagination({ currentPage: 10, totalPages: 20 });

      expect(pages).toEqual(["1", "…", "9", "10", "11", "…", "20"]);
    });
  });

  describe("when the current page is in the middle", () => {
    it("should mark the current page", () => {
      const { button } = renderPagination({ currentPage: 3 });

      expect(button("Page 3").getAttribute("aria-current")).toBe("page");
      expect(button("Page 2").getAttribute("aria-current")).toBeNull();
    });

    it("should go to the page that the user clicks", () => {
      const { click, onChange } = renderPagination({ currentPage: 3 });

      click("Page 4");

      expect(onChange).toHaveBeenCalledWith(4);
    });

    it("should go to the previous and the next page", () => {
      const { click, onChange } = renderPagination({ currentPage: 3 });

      click("Previous page");
      click("Next page");

      expect(onChange.mock.calls).toEqual([[2], [4]]);
    });

    it("should do nothing when the user clicks the current page", () => {
      const { click, onChange } = renderPagination({ currentPage: 3 });

      click("Page 3");

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe("when the current page is the first page", () => {
    it("should disable the previous button", () => {
      const { button } = renderPagination({ currentPage: 1 });

      expect(button("Previous page").disabled).toBe(true);
      expect(button("Next page").disabled).toBe(false);
    });
  });

  describe("when the current page is the last page", () => {
    it("should disable the next button", () => {
      const { button } = renderPagination({ currentPage: 5, totalPages: 5 });

      expect(button("Previous page").disabled).toBe(false);
      expect(button("Next page").disabled).toBe(true);
    });
  });

  describe("when the list has no items", () => {
    it("should show one page and disable the two arrows", () => {
      const { pages, button } = renderPagination({ totalPages: 0 });

      expect(pages).toEqual(["1"]);
      expect(button("Previous page").disabled).toBe(true);
      expect(button("Next page").disabled).toBe(true);
    });
  });

  describe("when the list loads", () => {
    it("should disable the buttons of the other pages", () => {
      const { button } = renderPagination({ currentPage: 2, isLoading: true });

      expect(button("Previous page").disabled).toBe(true);
      expect(button("Page 3").disabled).toBe(true);
      expect(button("Next page").disabled).toBe(true);
    });
  });
});

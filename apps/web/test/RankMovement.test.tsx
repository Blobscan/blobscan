// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";

import { RankMovement } from "~/components/Rankings/RankMovement";
import type { RankMovementProps } from "~/components/Rankings/RankMovement";
import { renderInDocument } from "./helpers/render";

let unmount: (() => void) | undefined;

function renderMovement(props: RankMovementProps) {
  const rendered = renderInDocument(<RankMovement {...props} />);

  unmount = rendered.unmount;

  const element = rendered.container.firstElementChild;

  return {
    element,
    text: rendered.container.textContent,
    label: element?.getAttribute("aria-label"),
    classes: (element?.getAttribute("class") ?? "").split(/\s+/),
  };
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("RankMovement", () => {
  describe("when the rank is better than the previous rank", () => {
    it("should show the number of positions in the positive color", () => {
      const { text, classes } = renderMovement({
        rank: 1,
        previousRank: 3,
        isNew: false,
      });

      expect(text).toBe("2");
      expect(classes).toContain("text-positive-light");
    });

    it("should have a label with the direction and the positions", () => {
      const { label } = renderMovement({
        rank: 1,
        previousRank: 3,
        isNew: false,
      });

      expect(label).toBe("Up 2 positions");
    });

    it("should use the singular for one position", () => {
      const { label } = renderMovement({
        rank: 2,
        previousRank: 3,
        isNew: false,
      });

      expect(label).toBe("Up 1 position");
    });
  });

  describe("when the rank is worse than the previous rank", () => {
    it("should show the number of positions in the negative color", () => {
      const { text, label, classes } = renderMovement({
        rank: 5,
        previousRank: 2,
        isNew: false,
      });

      expect(text).toBe("3");
      expect(label).toBe("Down 3 positions");
      expect(classes).toContain("text-negative-light");
    });
  });

  describe("when the rank is the same as the previous rank", () => {
    it("should show a muted dash", () => {
      const { text, label, classes } = renderMovement({
        rank: 4,
        previousRank: 4,
        isNew: false,
      });

      expect(text).toBe("–");
      expect(label).toBe("No change of position");
      expect(classes).toContain("text-contentTertiary-light");
    });
  });

  describe("when the entity is new", () => {
    it("should show a New label", () => {
      const { text } = renderMovement({
        rank: 2,
        previousRank: null,
        isNew: true,
      });

      expect(text).toBe("New");
    });
  });

  describe("when the entity has no rank and is not new", () => {
    it("should show nothing if the rank is null", () => {
      const { element } = renderMovement({
        rank: null,
        previousRank: 2,
        isNew: false,
      });

      expect(element).toBeNull();
    });

    it("should show nothing if the previous rank is null", () => {
      const { element } = renderMovement({
        rank: 2,
        previousRank: null,
        isNew: false,
      });

      expect(element).toBeNull();
    });
  });
});

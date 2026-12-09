// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { describe, expect, it } from "vitest";

import { ShareBar } from "~/components/Rankings/ShareBar";
import type { ShareBarProps } from "~/components/Rankings/ShareBar";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

const { container, render } = setupReducedMotionRoot();

async function renderBar(props: Partial<ShareBarProps> = {}) {
  await render(<ShareBar share={0.25} label="Share" {...props} />);

  return {
    segment: container.querySelector<HTMLElement>(
      '[aria-label="Share"] > [aria-label="Share"]'
    ),
  };
}

/** Moves the pointer on the segment. Returns the text of its tooltip. */
async function hover(segment: HTMLElement | null) {
  await act(async () => {
    segment?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    segment?.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  return document.querySelector('[role="tooltip"]')?.textContent;
}

describe("ShareBar", () => {
  describe("when the entity has a share", () => {
    it("should make the segment as long as the share", async () => {
      const { segment } = await renderBar({ share: 0.25 });

      expect(segment?.style.width).toBe("25%");
    });

    it("should tell in a tooltip that the share is a part of the network total", async () => {
      const { segment } = await renderBar({ share: 0.25 });

      expect(await hover(segment)).toContain("25% of the network total");
    });
  });

  describe("when the share is partial", () => {
    it("should tell in a tooltip that the share is a part of the entities that have a value", async () => {
      const { segment } = await renderBar({ share: 0.25, isPartial: true });

      expect(await hover(segment)).toContain(
        "25% of the total of the entities that have a value"
      );
    });
  });

  describe("when the entity has no share", () => {
    it("should show no segment", async () => {
      const { segment } = await renderBar({ share: null });

      expect(segment).toBeNull();
    });
  });
});

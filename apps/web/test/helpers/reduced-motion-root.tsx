import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, vi } from "vitest";

/**
 * Sets up a React root for the tests of a file. Each test gets a new root.
 * The tests run with reduced motion, so that the animations give their final
 * values at once.
 *
 * Call it at the top level of a test file that uses happy-dom.
 */
export function setupReducedMotionRoot() {
  const container = document.createElement("div");
  document.body.appendChild(container);
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const originalMatchMedia = window.matchMedia.bind(window);
    vi.spyOn(window, "matchMedia").mockImplementation((query) => {
      const media = originalMatchMedia(query);
      Object.defineProperty(media, "matches", { value: true });
      return media;
    });
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function render(node: ReactNode) {
    await act(async () => root.render(node));
  }

  return { container, render };
}

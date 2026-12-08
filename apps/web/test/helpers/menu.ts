import { act } from "react-dom/test-utils";

/**
 * Opens the items panel of a Headless UI menu. The menu opens on the
 * pointerdown and click events of its button, and shows the panel after the
 * next tick.
 */
export async function openMenu(button: HTMLElement | null | undefined) {
  await act(async () => {
    button?.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, button: 0 })
    );
    button?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/**
 * Gives the items that show in the open menu panel.
 */
export function getMenuItems() {
  return [...document.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]')];
}

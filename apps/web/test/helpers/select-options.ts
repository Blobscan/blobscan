import { act } from "react-dom/test-utils";

/**
 * Opens the options panel of a select. Headless UI opens it on the
 * mousedown and click events of the button, and shows the panel after the
 * next tick.
 */
export async function openOptions(button: HTMLElement | null | undefined) {
  await act(async () => {
    button?.dispatchEvent(
      new MouseEvent("mousedown", { bubbles: true, button: 0 })
    );
    button?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/**
 * Gives the options that show in the open options panel.
 */
export function getOptions() {
  return [...document.querySelectorAll<HTMLElement>('[role="option"]')];
}

/**
 * Selects an option of the open options panel. The Headless UI combobox
 * selects an option only after the pointer and mouse events of a real click.
 */
export async function selectOption(option: HTMLElement | null | undefined) {
  await act(async () => {
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"]) {
      option?.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));
    }
    option?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/**
 * Types a text in the search field of a combobox.
 */
export async function typeInSearchField(
  input: HTMLInputElement | null | undefined,
  text: string
) {
  await act(async () => {
    if (!input) return;

    input.focus();
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value"
    )?.set;
    setValue?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/**
 * Gives the button that opens the options panel of a combobox.
 */
export function getComboboxToggle(container: HTMLElement) {
  return container.querySelector<HTMLElement>(
    'button[aria-haspopup="listbox"]'
  );
}

/**
 * Gives the search field of a combobox.
 */
export function getSearchField(container: HTMLElement) {
  return container.querySelector<HTMLInputElement>('input[role="combobox"]');
}

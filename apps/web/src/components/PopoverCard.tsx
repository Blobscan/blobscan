import { forwardRef } from "react";
import type { FC, HTMLAttributes } from "react";
import { CheckIcon } from "@heroicons/react/20/solid";
import cn from "classnames";

/**
 * The inner space of a popover card. "content" is for text, for example a
 * tooltip. "menu" is for a list of options that have their own padding.
 */
export type PopoverCardPadding = "content" | "menu";

const PADDING_CLASSES: Record<PopoverCardPadding, string> = {
  content: "px-4 py-3",
  menu: "p-1",
};

/**
 * The classes of a popover card: the surface, the border, the accent line on
 * the top edge, the corners and the shadow. Use them when a library renders
 * the floating element, for example the options of a Headless UI listbox.
 */
export function getPopoverCardClassName(
  padding: PopoverCardPadding = "content"
) {
  return cn(
    "rounded-[10px] border border-t-[3px] border-border-light border-t-accent-light bg-surface-light shadow-lg",
    "text-contentSecondary-light",
    "dark:border-border-dark dark:border-t-accent-dark dark:bg-surface-dark dark:text-contentSecondary-dark dark:shadow-lg dark:shadow-black/40",
    PADDING_CLASSES[padding]
  );
}

/**
 * The neutral overlay of a menu row in a popover card when the pointer is on
 * it. It keeps the text and the icons easy to read in light and dark mode.
 */
export const POPOVER_MENU_ITEM_HOVER_CLASS_NAME =
  "hover:bg-black/5 dark:hover:bg-white/10";

/**
 * The same overlay for the active menu row, for example the option that has
 * the keyboard focus.
 */
export const POPOVER_MENU_ITEM_ACTIVE_CLASS_NAME =
  "bg-black/5 dark:bg-white/10";

/**
 * The corner of a menu panel that is near its button. The panel grows from
 * this corner when it opens.
 */
export type PopoverMenuOrigin = "top-left" | "top-right";

/**
 * The classes of a menu panel that a library renders, for example the
 * options of a Headless UI listbox or the items of a Headless UI menu: the
 * popover card, the minimum width and the open and close transition.
 */
export function getPopoverMenuClassName(origin: PopoverMenuOrigin) {
  return cn(
    getPopoverCardClassName("menu"),
    "z-50 min-w-48 focus:outline-none",
    origin === "top-left" ? "origin-top-left" : "origin-top-right",
    "transition duration-100 ease-out data-[closed]:scale-95 data-[closed]:opacity-0"
  );
}

/**
 * The classes of a row in a menu panel. An active row, for example the row
 * that has the keyboard focus, gets the active overlay.
 */
export function getPopoverMenuItemClassName(isActive: boolean) {
  return cn(
    "flex cursor-pointer select-none items-center justify-between gap-3 rounded-md px-2.5 py-1.5",
    { [POPOVER_MENU_ITEM_ACTIVE_CLASS_NAME]: isActive }
  );
}

export type PopoverMenuItemContentProps = {
  label: string;
  /** A line under the label, for example the unit. */
  description?: string;
  /** The selected row has a bold label and a check mark. */
  isSelected: boolean;
};

/**
 * The content of a row in a menu panel: the label, an optional description
 * and a check mark for the selected row. The check mark keeps its space on
 * all the rows, so that the labels stay aligned.
 */
export const PopoverMenuItemContent: FC<PopoverMenuItemContentProps> =
  function ({ label, description, isSelected }) {
    return (
      <>
        <div className="flex flex-col">
          <span
            className={cn("text-sm text-content-light dark:text-content-dark", {
              "font-medium": isSelected,
            })}
          >
            {label}
          </span>
          {description && (
            <span className="text-xs text-hint-light dark:text-hint-dark">
              {description}
            </span>
          )}
        </div>
        <CheckIcon
          aria-hidden="true"
          className={cn("h-4 w-4 text-accent-light dark:text-accent-dark", {
            invisible: !isSelected,
          })}
        />
      </>
    );
  };

export type PopoverCardProps = HTMLAttributes<HTMLDivElement> & {
  padding?: PopoverCardPadding;
};

/**
 * The card of the floating panels: tooltips and chart header menus. It
 * gives the look only. The tooltip or the menu sets the position and the
 * open and close behavior.
 */
export const PopoverCard = forwardRef<HTMLDivElement, PopoverCardProps>(
  function PopoverCard({ padding = "content", className, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn(getPopoverCardClassName(padding), className)}
        {...props}
      />
    );
  }
);

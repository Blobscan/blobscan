import { forwardRef } from "react";
import type { HTMLAttributes } from "react";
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

import React, { Fragment, useCallback, useRef, useState } from "react";
import { Transition } from "@headlessui/react";
import {
  CheckIcon,
  ChevronUpDownIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import cn from "classnames";

import { Icon } from "../Icon";
import { IconButton } from "../IconButton";
import {
  getPopoverCardClassName,
  POPOVER_MENU_ITEM_ACTIVE_CLASS_NAME,
  POPOVER_MENU_ITEM_HOVER_CLASS_NAME,
} from "../PopoverCard";
import { Scrollable } from "../Scrollable";

export type TValue = string | number | bigint;

export type TMultiple = boolean;
export type TNullable = boolean;

export interface SelectOption<T extends TValue> {
  value: T;
  label?: React.ReactNode;
  searchText?: string;
  /**
   * The heading of the group of the option in the options panel. The options
   * of a group must be next to each other in the list of options.
   */
  group?: string;
}

export type SelectedOption<
  T extends TValue,
  M extends TMultiple,
  N extends TNullable
> = M extends true
  ? N extends true
    ? SelectOption<T>[] | null
    : SelectOption<T>[]
  : N extends true
  ? SelectOption<T> | null
  : SelectOption<T>;

export interface BaseSelectProps<
  T extends TValue,
  M extends TMultiple = false,
  N extends TNullable = false
> {
  options: readonly SelectOption<T>[];
  selected: SelectedOption<T, M, N>;
  multiple?: M;
  nullable?: N;
  disabled?: boolean;
  placeholder?: string;

  onChange: OnChangeFn<T, M, N>;
}

export type OnChangeFn<
  T extends TValue,
  M extends TMultiple,
  N extends TNullable
> = (newOption: SelectedOption<T, M, N>) => void;

export interface SelectLayoutProps {
  as?: React.ElementType;
  children: React.ReactNode;
  disabled?: boolean;
  optionsPanel: React.ReactNode;
  open?: boolean;
  showClear: boolean;
  toggleAs?: React.ElementType;

  onClear?(): void;
}

/** The largest height of the options panel, in px. */
const OPTIONS_PANEL_MAX_HEIGHT = 240;
/**
 * The smallest height of the options panel, in px: about one option row. The
 * panel keeps it when the select is partly outside the window.
 */
const OPTIONS_PANEL_MIN_HEIGHT = 40;
/** The space between the select and its options panel, in px (`mt-1`). */
const OPTIONS_PANEL_GAP = 4;
/** The smallest space that the panel keeps from the edge of the window. */
const VIEWPORT_MARGIN = 8;

type OptionsPanelPlacement = "bottom" | "top";
type OptionsPanelAlignment = "left" | "right";

interface OptionsPanelPosition {
  placement: OptionsPanelPlacement;
  align: OptionsPanelAlignment;
  maxHeight: number;
}

const DEFAULT_OPTIONS_PANEL_POSITION: OptionsPanelPosition = {
  placement: "bottom",
  align: "left",
  maxHeight: OPTIONS_PANEL_MAX_HEIGHT,
};

/**
 * Finds where the options panel opens.
 *
 * - The panel opens below the select. When the panel does not fit below the
 *   select and there is more space above it, the panel opens above the
 *   select. The height of the panel is limited to the space on that side, so
 *   that all the options stay in the window. The page cannot scroll while the
 *   panel is open.
 * - The panel starts at the left edge of the select. When it does not fit on
 *   the right and there is more space on the left, it ends at the right edge
 *   of the select.
 */
function getOptionsPanelPosition(
  select: DOMRect,
  panel: { width: number; height: number },
  viewport: { width: number; height: number }
): OptionsPanelPosition {
  const spaceBelow =
    viewport.height - select.bottom - OPTIONS_PANEL_GAP - VIEWPORT_MARGIN;
  const spaceAbove = select.top - OPTIONS_PANEL_GAP - VIEWPORT_MARGIN;
  const height = Math.min(panel.height, OPTIONS_PANEL_MAX_HEIGHT);
  const placement: OptionsPanelPlacement =
    height > spaceBelow && spaceAbove > spaceBelow ? "top" : "bottom";
  const space = placement === "top" ? spaceAbove : spaceBelow;

  const spaceRight = viewport.width - select.left - VIEWPORT_MARGIN;
  const spaceLeft = select.right - VIEWPORT_MARGIN;
  const align: OptionsPanelAlignment =
    panel.width > spaceRight && spaceLeft > spaceRight ? "right" : "left";

  return {
    placement,
    align,
    maxHeight: Math.max(
      Math.min(OPTIONS_PANEL_MAX_HEIGHT, Math.floor(space)),
      OPTIONS_PANEL_MIN_HEIGHT
    ),
  };
}

function isSamePosition(a: OptionsPanelPosition, b: OptionsPanelPosition) {
  return (
    a.placement === b.placement &&
    a.align === b.align &&
    a.maxHeight === b.maxHeight
  );
}

export const SelectLayout = React.forwardRef<HTMLDivElement, SelectLayoutProps>(
  function SelectLayout(
    { as, disabled, toggleAs, children, optionsPanel, showClear, onClear },
    forwardedRef
  ) {
    const WrapperComponent = as ?? "div";
    const ToggleComponent = toggleAs ?? "div";
    const containerRef = useRef<HTMLDivElement>(null);
    const stopWatchingPanelRef = useRef<(() => void) | null>(null);
    const [panelPosition, setPanelPosition] = useState<OptionsPanelPosition>(
      DEFAULT_OPTIONS_PANEL_POSITION
    );

    // The panel mounts each time the select opens. Measure it before the
    // browser paints it, so that it does not move after it shows. Measure it
    // again when its options change (for example, the search of a combobox)
    // and when the window changes size.
    const watchPanel = useCallback((panel: HTMLDivElement | null) => {
      stopWatchingPanelRef.current?.();
      stopWatchingPanelRef.current = null;

      if (!panel) {
        return;
      }

      const measure = () => {
        const container = containerRef.current;

        if (!container) {
          return;
        }

        // `scrollHeight` does not include the border, but `maxHeight` does.
        const border = panel.offsetHeight - panel.clientHeight;
        const position = getOptionsPanelPosition(
          container.getBoundingClientRect(),
          { width: panel.offsetWidth, height: panel.scrollHeight + border },
          { width: window.innerWidth, height: window.innerHeight }
        );

        setPanelPosition((current) =>
          isSamePosition(current, position) ? current : position
        );
      };

      measure();

      window.addEventListener("resize", measure);

      let observer: ResizeObserver | undefined;

      if (typeof ResizeObserver !== "undefined" && panel.firstElementChild) {
        observer = new ResizeObserver(measure);
        observer.observe(panel.firstElementChild);
      }

      stopWatchingPanelRef.current = () => {
        window.removeEventListener("resize", measure);
        observer?.disconnect();
      };
    }, []);

    return (
      <div ref={containerRef} className="relative">
        <WrapperComponent
          aria-label="Open select"
          className={cn(
            "flex h-9 w-full min-w-20 items-center justify-between rounded-lg border border-transparent",
            "bg-controlBackground-light px-2  text-left text-sm shadow-md hover:border ",
            "focus:outline-none focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-white active:border-controlBorderHighlight-dark",
            {
              "cursor-not-allowed opacity-40 hover:border-transparent dark:bg-opacity-40 dark:hover:border-transparent":
                disabled,
              "cursor-pointer": !disabled,
            },
            "ui-open:border-controlActive-light dark:bg-controlBackground-dark dark:hover:border-controlBorderHighlight-dark dark:ui-open:border-controlActive-dark"
          )}
        >
          <Scrollable ref={forwardedRef}>{children}</Scrollable>
          <div className="ml-1 flex items-center gap-1">
            {showClear && (
              <IconButton
                variant={disabled ? "disabled" : "default"}
                onClick={(e) => {
                  if (onClear && !disabled) {
                    onClear();
                  }

                  e.stopPropagation();
                }}
                aria-label="Clear all"
              >
                <XMarkIcon />
              </IconButton>
            )}
            <ToggleComponent
              className={cn({
                "hover:fill-iconHighlight-lighthover:text-iconHighlight-light         hover:dark:fill-iconHighlight-dark hover:dark:text-iconHighlight-dark":
                  !disabled,
              })}
            >
              <Icon src={ChevronUpDownIcon} size="lg" />
            </ToggleComponent>
          </div>
        </WrapperComponent>
        <Transition
          as={Fragment}
          leave="transition ease-in duration-100"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div
            ref={watchPanel}
            data-placement={panelPosition.placement}
            data-align={panelPosition.align}
            style={{ maxHeight: panelPosition.maxHeight }}
            className={cn(
              getPopoverCardClassName("menu"),
              panelPosition.placement === "top" ? "bottom-full mb-1" : "mt-1",
              panelPosition.align === "right" ? "right-0" : "left-0",
              "absolute z-50 w-max min-w-full max-w-xs overflow-auto text-sm focus:outline-none",
              "transition-colors dark:[&::-webkit-scrollbar-corner]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300 dark:[&::-webkit-scrollbar-thumb]:bg-primary-800 dark:hover:[&::-webkit-scrollbar-thumb]:bg-accentHighlight-dark/60 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-gray-100 dark:[&::-webkit-scrollbar-track]:bg-surface-dark/60 [&::-webkit-scrollbar]:max-h-1.5 [&::-webkit-scrollbar]:max-w-1.5"
            )}
          >
            {optionsPanel}
          </div>
        </Transition>
      </div>
    );
  }
);
export interface OptionLayoutProps<T extends TValue> {
  option: SelectOption<T>;
  selected?: boolean;
  focused?: boolean;
}

export function OptionLayout<T extends TValue>({
  option,
  selected,
  focused,
}: OptionLayoutProps<T>) {
  return (
    <div
      className={cn(
        "relative cursor-pointer select-none",
        "flex items-center justify-between gap-3 rounded-md px-2.5 py-1.5",
        "text-content-light dark:text-content-dark",
        POPOVER_MENU_ITEM_HOVER_CLASS_NAME,
        {
          [POPOVER_MENU_ITEM_ACTIVE_CLASS_NAME]: focused,
        }
      )}
    >
      <div
        className={cn("truncate text-sm", {
          "font-medium": selected,
        })}
      >
        {option.label ?? option.value}
      </div>
      {selected && (
        <Icon
          src={CheckIcon}
          className="shrink-0 text-accent-light dark:text-accent-dark"
        />
      )}
    </div>
  );
}

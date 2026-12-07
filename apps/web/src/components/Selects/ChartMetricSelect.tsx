import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
} from "@headlessui/react";
import { CheckIcon, ChevronDownIcon } from "@heroicons/react/20/solid";
import cn from "classnames";

import {
  getPopoverCardClassName,
  POPOVER_MENU_ITEM_ACTIVE_CLASS_NAME,
} from "../PopoverCard";

export type ChartMetricOption<T extends string> = {
  value: T;
  /** The short text of the button and of the option. */
  label: string;
  /** A line under the label in the menu, for example the unit. */
  description?: string;
};

export type ChartMetricSelectProps<T extends string> = {
  options: readonly ChartMetricOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** The text that a screen reader says for the button. */
  "aria-label": string;
};

/**
 * A small dropdown for a chart header that selects what the chart shows. It
 * has the style of the other header controls, not of the control bar
 * selects, because it does not filter the data. The menu floats above the
 * chart card, so the card does not cut it.
 */
export function ChartMetricSelect<T extends string>({
  options,
  value,
  onChange,
  "aria-label": ariaLabel,
}: ChartMetricSelectProps<T>) {
  const selected = options.find((o) => o.value === value) ?? options[0];

  return (
    <Listbox value={selected?.value} onChange={onChange}>
      <ListboxButton
        aria-label={ariaLabel}
        className={cn(
          "group inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium",
          "text-contentSecondary-light ring-1 ring-inset ring-border-light",
          "hover:bg-black/5 hover:text-content-light",
          "dark:text-contentSecondary-dark dark:ring-border-dark",
          "dark:hover:bg-white/10 dark:hover:text-content-dark",
          "focus:outline-none data-[focus]:ring-2 data-[focus]:ring-accent-light dark:data-[focus]:ring-accent-dark",
          "data-[open]:bg-black/5 data-[open]:text-content-light",
          "dark:data-[open]:bg-white/10 dark:data-[open]:text-content-dark"
        )}
      >
        {selected?.label}
        <ChevronDownIcon
          aria-hidden="true"
          className="h-3.5 w-3.5 transition-transform duration-150 group-data-[open]:rotate-180"
        />
      </ListboxButton>
      <ListboxOptions
        anchor={{ to: "bottom end", gap: 4 }}
        transition
        className={cn(
          getPopoverCardClassName("menu"),
          "z-50 min-w-48 focus:outline-none",
          "origin-top-right transition duration-100 ease-out data-[closed]:scale-95 data-[closed]:opacity-0"
        )}
      >
        {options.map((option) => (
          <ListboxOption
            key={option.value}
            value={option.value}
            className={({ focus }) =>
              cn(
                "group flex cursor-pointer select-none items-center justify-between gap-3 rounded-md px-2.5 py-1.5",
                { [POPOVER_MENU_ITEM_ACTIVE_CLASS_NAME]: focus }
              )
            }
          >
            <div className="flex flex-col">
              <span
                className={cn(
                  "text-sm text-content-light dark:text-content-dark",
                  "group-data-[selected]:font-medium"
                )}
              >
                {option.label}
              </span>
              {option.description && (
                <span className="text-xs text-hint-light dark:text-hint-dark">
                  {option.description}
                </span>
              )}
            </div>
            <CheckIcon
              aria-hidden="true"
              className="invisible h-4 w-4 text-accent-light group-data-[selected]:visible dark:text-accent-dark"
            />
          </ListboxOption>
        ))}
      </ListboxOptions>
    </Listbox>
  );
}

import type { FC } from "react";
import NextLink from "next/link";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { CheckIcon } from "@heroicons/react/20/solid";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import cn from "classnames";

import { iconVariants } from "~/components/IconButton";
import {
  getPopoverCardClassName,
  POPOVER_MENU_ITEM_ACTIVE_CLASS_NAME,
} from "~/components/PopoverCard";

export type StatsChartPageLink = {
  label: string;
  href: string;
};

export type StatsChartPageHeaderProps = {
  /** The name of the chart, the last part of the breadcrumb. */
  title: string;
  /** The stats section of the chart. "Stats" goes back to its tab. */
  section: StatsChartPageLink;
  /**
   * The charts of the section, the current chart included. With two charts
   * or more, the arrow next to the title opens them in a menu.
   */
  charts: (StatsChartPageLink & { isCurrent?: boolean })[];
};

/**
 * The header of a stats chart page: a breadcrumb title. "Stats" goes back to
 * the section tab of the chart. The arrow after the chart name opens the
 * other charts of the section. The arrow has the style of the navigation
 * arrows of the details pages.
 */
export const StatsChartPageHeader: FC<StatsChartPageHeaderProps> = function ({
  title,
  section,
  charts,
}) {
  const menuLabel = `Other ${section.label} Stats`;

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex min-w-0 items-center gap-2 text-2xl font-bold"
    >
      <NextLink
        href={section.href}
        className="shrink-0 text-contentTertiary-light transition-colors hover:text-content-light dark:text-contentTertiary-dark dark:hover:text-content-dark"
      >
        Stats
      </NextLink>
      <ChevronRightIcon
        aria-hidden="true"
        className="h-5 w-5 shrink-0 text-icon-light dark:text-icon-dark"
      />
      <span aria-current="page" className="truncate">
        {title}
      </span>
      {charts.length > 1 && (
        <Menu>
          <MenuButton
            aria-label={menuLabel}
            title={menuLabel}
            className={cn(iconVariants({ size: "lg" }), "group")}
          >
            <ChevronDownIcon className="transition-transform duration-150 group-data-[open]:rotate-180" />
          </MenuButton>
          <MenuItems
            anchor={{ to: "bottom start", gap: 4 }}
            transition
            className={cn(
              getPopoverCardClassName("menu"),
              "z-50 min-w-48 focus:outline-none",
              "origin-top-left transition duration-100 ease-out data-[closed]:scale-95 data-[closed]:opacity-0"
            )}
          >
            {charts.map(({ label, href, isCurrent }) => (
              <MenuItem key={href}>
                {({ focus }) => (
                  <NextLink
                    href={href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={cn(
                      "flex cursor-pointer select-none items-center justify-between gap-3 rounded-md px-2.5 py-1.5",
                      { [POPOVER_MENU_ITEM_ACTIVE_CLASS_NAME]: focus }
                    )}
                  >
                    <span
                      className={cn(
                        "text-sm text-content-light dark:text-content-dark",
                        { "font-medium": isCurrent }
                      )}
                    >
                      {label}
                    </span>
                    <CheckIcon
                      aria-hidden="true"
                      className={cn(
                        "h-4 w-4 text-accent-light dark:text-accent-dark",
                        { invisible: !isCurrent }
                      )}
                    />
                  </NextLink>
                )}
              </MenuItem>
            ))}
          </MenuItems>
        </Menu>
      )}
    </nav>
  );
};

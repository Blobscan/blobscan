import type { FC } from "react";
import NextLink from "next/link";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";

import { IconButton } from "~/components/IconButton";
import {
  getPopoverMenuClassName,
  getPopoverMenuItemClassName,
  PopoverMenuItemContent,
} from "~/components/PopoverCard";

export type StatsChartPageLink = {
  label: string;
  href: string;
};

export type StatsChartPageMenuItem = StatsChartPageLink & {
  /** The chart of the page. The menu shows a check mark next to it. */
  isCurrent: boolean;
};

export type StatsChartPageHeaderProps = {
  /** The name of the chart, the last part of the breadcrumb. */
  chartLabel: string;
  /**
   * The stats section of the chart. "Stats" links to it, and the menu
   * button uses its label.
   */
  sectionLink: StatsChartPageLink;
  /**
   * The charts of the section, the current chart included. With two charts
   * or more, the arrow next to the chart name opens them in a menu.
   */
  charts: StatsChartPageMenuItem[];
};

/**
 * The header of a stats chart page: a breadcrumb title. "Stats" goes back to
 * the section tab of the chart. The arrow after the chart name opens the
 * charts of the section. The arrow has the style of the navigation arrows of
 * the details pages.
 */
export const StatsChartPageHeader: FC<StatsChartPageHeaderProps> = function ({
  chartLabel,
  sectionLink,
  charts,
}) {
  const menuLabel = `${sectionLink.label} Charts`;

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex min-w-0 items-center gap-2 text-2xl font-bold"
    >
      <NextLink
        href={sectionLink.href}
        className="shrink-0 text-contentTertiary-light transition-colors hover:text-content-light dark:text-contentTertiary-dark dark:hover:text-content-dark"
      >
        Stats
      </NextLink>
      <ChevronRightIcon
        aria-hidden="true"
        className="h-5 w-5 shrink-0 text-icon-light dark:text-icon-dark"
      />
      <span aria-current="page" className="truncate">
        {chartLabel}
      </span>
      {charts.length > 1 && (
        <Menu>
          <MenuButton
            as={IconButton}
            size="lg"
            aria-label={menuLabel}
            title={menuLabel}
            className="group"
          >
            <ChevronDownIcon className="transition-transform duration-150 group-data-[open]:rotate-180" />
          </MenuButton>
          <MenuItems
            anchor={{ to: "bottom start", gap: 4 }}
            transition
            className={getPopoverMenuClassName("top-left")}
          >
            {charts.map(({ label, href, isCurrent }) => (
              <MenuItem key={href}>
                {({ focus }) => (
                  <NextLink
                    href={href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={getPopoverMenuItemClassName(focus)}
                  >
                    <PopoverMenuItemContent
                      label={label}
                      isSelected={isCurrent}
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

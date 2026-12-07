import type { FC, ReactNode } from "react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Popover,
  PopoverButton,
  PopoverPanel,
  Transition,
} from "@headlessui/react";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import cn from "classnames";

import { useHover } from "~/hooks/useHover";
import { useEnv } from "~/providers/Env";
import type { RenderableIcon } from "~/types/icons";
import type { ExpandibleNavigationItem, NavigationItem } from "../content";
import { getNavigationItems, isExpandibleNavigationItem } from "../content";
import { Icon } from "./Icon";
import { POPOVER_MENU_ITEM_HOVER_CLASS_NAME, PopoverCard } from "./PopoverCard";

export const NavigationMenus: FC = () => {
  const { env } = useEnv();
  const navigationItems = useMemo(
    () => getNavigationItems(env?.PUBLIC_NETWORK_NAME),
    [env]
  );

  return (
    <div className="items-center gap-4 xl:flex">
      {navigationItems.map((item) =>
        isExpandibleNavigationItem(item) ? (
          <NavigationLinksMenu key={item.label} {...item} />
        ) : (
          <NavigationLink key={item.label} {...item} />
        )
      )}
    </div>
  );
};

const NavigationLinkBase: FC<{
  label: ReactNode;
  icon: RenderableIcon;
  isHovered: boolean;
}> = function ({ label, icon, isHovered }) {
  return (
    <div
      className={`flex items-center gap-1 ${
        isHovered
          ? "text-iconHighlight-light dark:text-iconHighlight-dark"
          : "text-content-light dark:text-content-dark"
      }  text-sm transition-colors`}
    >
      <Icon src={icon} />
      {label}
    </div>
  );
};

export type NavigationLinkProps = NavigationItem;

const NavigationLink: FC<NavigationLinkProps> = function NavigationItem({
  label,
  href,
  icon,
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <Link
      href={href}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <NavigationLinkBase label={label} icon={icon} isHovered={isHovered} />
    </Link>
  );
};

type NavigationLinkMenuProps = ExpandibleNavigationItem;

const NavigationLinksMenu: FC<NavigationLinkMenuProps> = function ({
  label,
  icon,
  items,
}) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [popoverAlignment, setPopoverAlignment] = useState("left-0");
  const isHovered = useHover(popoverRef);

  useEffect(() => {
    if (popoverRef.current && isHovered) {
      const popoverRect = popoverRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;

      // Check if the popover would overflow the right edge of the viewport
      if (popoverRect.right + 150 > viewportWidth) {
        setPopoverAlignment("right-0");
      } else {
        setPopoverAlignment("left-0");
      }
    }
  }, [isHovered]);

  return (
    <Popover
      ref={popoverRef}
      className="relative flex items-center justify-center"
    >
      {() => {
        return (
          <>
            <PopoverButton>
              <NavigationLinkBase
                label={
                  <>
                    {label}
                    <ChevronDownIcon
                      className={`h-3 w-3 font-bold group-hover:text-opacity-80`}
                      aria-hidden="true"
                    />
                  </>
                }
                icon={icon}
                isHovered={isHovered}
              />
              {/*
                    Empty div that allows us to move the cursor down to the menu without
                    without losing the hover state on the button
              */}
              <div className="h-4 w-full md:absolute" />
            </PopoverButton>

            <Transition
              show={isHovered}
              as={Fragment}
              enter="transition ease-out duration-200"
              enterFrom="opacity-0 translate-y-1"
              enterTo="opacity-100 translate-y-0"
              leave="transition ease-in duration-150"
              leaveFrom="opacity-100 translate-y-0"
              leaveTo="opacity-0 translate-y-1"
            >
              <PopoverPanel
                className={`${popoverAlignment} top-8 z-10 w-44 md:absolute`}
                static
              >
                <PopoverCard padding="menu" className="flex flex-col">
                  {items.map(({ href, label, icon }, index) => (
                    <PopoverButton
                      key={index}
                      as={Link}
                      href={href}
                      className={cn(
                        "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs transition-colors",
                        POPOVER_MENU_ITEM_HOVER_CLASS_NAME,
                        "text-contentSecondary-light hover:text-content-light",
                        "dark:text-contentSecondary-dark dark:hover:text-content-dark",
                        "focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-light dark:focus-visible:ring-accent-dark"
                      )}
                    >
                      {icon && <Icon src={icon} size="md" />}
                      {label}
                    </PopoverButton>
                  ))}
                </PopoverCard>
              </PopoverPanel>
            </Transition>
          </>
        );
      }}
    </Popover>
  );
};

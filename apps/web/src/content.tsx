import { ArrowsRightLeftIcon, CubeIcon } from "@heroicons/react/24/outline";
import {
  BookOpenIcon,
  ChartBarIcon,
  ChartPieIcon,
  CommandLineIcon,
  Squares2X2Icon,
  TrophyIcon,
} from "@heroicons/react/24/solid";

import { BlobIcon } from "~/components/BlobIcon";
import EthereumIcon from "~/icons/ethereum.svg";
import { routes } from "~/routes";
import { DEFAULT_RANKING_CATEGORY } from "~/schemas/rankings";
import { BLOBSCAN_EXPLORERS } from "./explorers";
import type { Network } from "./types";
import type { RenderableIcon } from "./types/icons";

export type NavigationItem = {
  label: string;
  href: string;
  icon: RenderableIcon;
};

export type ExpandibleNavigationItem = {
  icon: RenderableIcon;
  label: string;
  items: ExpandibleNavigationSubItem[];
};

export type ExpandibleNavigationSubItem = {
  icon?: RenderableIcon;
  label: string;
  href: string;
};

export function isExpandibleNavigationItem(
  item: unknown
): item is ExpandibleNavigationItem {
  return typeof item === "object" && item !== null && "items" in item;
}

export const getNavigationItems = (
  networkName?: Network
): Array<NavigationItem | ExpandibleNavigationItem> => {
  const items = [
    {
      label: "Blockchain",
      icon: Squares2X2Icon,
      items: [
        {
          icon: BlobIcon,
          label: "Blobs",
          href: routes.blobs,
        },
        {
          icon: CubeIcon,
          label: "Blocks",
          href: routes.blocks,
        },
        {
          icon: ArrowsRightLeftIcon,
          label: "Transactions",
          href: routes.txs,
        },
      ],
    },
    {
      label: "Networks",
      icon: EthereumIcon,
      items: BLOBSCAN_EXPLORERS.map((e) => ({
        label: e.label,
        href: e.url,
      })),
    },
    {
      label: "Analytics",
      icon: ChartBarIcon,
      items: [
        {
          icon: ChartPieIcon,
          label: "Stats",
          href: routes.stats,
        },
        {
          icon: TrophyIcon,
          label: "Rankings",
          // The link has the default category, so the URL always shows
          // the category of the page.
          href: routes.rankingsCategory(DEFAULT_RANKING_CATEGORY),
        },
      ],
    },
    {
      label: "API",
      icon: CommandLineIcon,
      href: BLOBSCAN_EXPLORERS.find((e) => e.id === networkName)?.apiUrl ?? "",
    },
    {
      label: "Docs",
      icon: BookOpenIcon,
      href: "https://docs.blobscan.com",
    },
  ];

  return items;
};

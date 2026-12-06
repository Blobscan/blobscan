import type { FC } from "react";
import {
  ArrowsRightLeftIcon,
  ArrowTrendingUpIcon,
  CircleStackIcon,
  CurrencyDollarIcon,
  GlobeAltIcon,
} from "@heroicons/react/24/outline";

import { BlobIcon } from "~/components/BlobIcon";
import { SectionTabs } from "~/components/Tabs/SectionTabs";
import type { SectionConfig } from "~/components/Tabs/SectionTabs";
import { useSectionParam } from "~/hooks/useSectionParam";
import { BlobUsageTab } from "./BlobUsageTab";
import { BlobsTab } from "./BlobsTab";
import { EthPriceTab } from "./EthPriceTab";
import { FeesTab } from "./FeesTab";
import { NetworkTab } from "./NetworkTab";
import { TransactionsTab } from "./TransactionsTab";
import type { StatsSectionProps } from "./types";

export type { StatsSectionProps } from "./types";

export const STATS_SECTIONS = [
  "blobs",
  "usage",
  "transactions",
  "fees",
  "network",
  "price",
] as const;

export type StatsSection = (typeof STATS_SECTIONS)[number];

const DEFAULT_SECTION: StatsSection = "blobs";

/** The label, the icon and the component of each section. */
const SECTIONS: Record<StatsSection, SectionConfig<StatsSectionProps>> = {
  blobs: { label: "Blobs", icon: BlobIcon, Component: BlobsTab },
  usage: {
    label: "Blob Usage",
    icon: CircleStackIcon,
    Component: BlobUsageTab,
  },
  transactions: {
    label: "Transactions",
    icon: ArrowsRightLeftIcon,
    Component: TransactionsTab,
  },
  fees: { label: "Fees", icon: CurrencyDollarIcon, Component: FeesTab },
  network: { label: "Network", icon: GlobeAltIcon, Component: NetworkTab },
  price: {
    label: "ETH Price",
    icon: ArrowTrendingUpIcon,
    Component: EthPriceTab,
  },
};

/** Gives the sections that the network has: only mainnet has an ETH price. */
export function getStatsSections(isMainnet?: boolean): StatsSection[] {
  return STATS_SECTIONS.filter((s) => s !== "price" || isMainnet === true);
}

/**
 * The selected section of the stats page, from the URL. An unknown value,
 * for example a section of the old page, selects the first section.
 */
export function useStatsSection(isMainnet?: boolean) {
  return useSectionParam(STATS_SECTIONS, {
    defaultSection: DEFAULT_SECTION,
    available: getStatsSections(isMainnet),
  });
}

/** The tabs of the stats page: one section for each group of metrics. */
export const StatsTabs: FC<StatsSectionProps> = function (props) {
  const { section, setSection, isReady } = useStatsSection(props.isMainnet);

  // Wait for the URL selection before the tab bar sets its first position.
  if (!isReady) {
    return null;
  }

  return (
    <SectionTabs
      sections={getStatsSections(props.isMainnet)}
      config={SECTIONS}
      selected={section}
      onChange={setSection}
      sectionProps={props}
    />
  );
};

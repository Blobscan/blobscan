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
import type { StatsSection } from "~/hooks/useStatsSection";
import { useStatsSection } from "~/hooks/useStatsSection";
import { BlobUsageTab } from "./BlobUsageTab";
import { BlobsTab } from "./BlobsTab";
import { EthPriceTab } from "./EthPriceTab";
import { FeesTab } from "./FeesTab";
import { NetworkTab } from "./NetworkTab";
import { TransactionsTab } from "./TransactionsTab";
import type { StatsSectionProps } from "./types";

export type { StatsQuery, StatsSectionProps } from "./types";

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

/** The tabs of the stats page: one section for each group of metrics. */
export const StatsTabs: FC<StatsSectionProps> = function (props) {
  const { section, setSection, sections, isReady } = useStatsSection(
    props.hasEthPrice
  );

  // Wait for the URL selection before the tab bar sets its first position.
  if (!isReady) {
    return null;
  }

  return (
    <SectionTabs
      sections={sections}
      config={SECTIONS}
      selected={section}
      onChange={setSection}
      sectionProps={props}
    />
  );
};

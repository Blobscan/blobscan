import type { FC } from "react";
import {
  ArrowsRightLeftIcon,
  ArrowTrendingUpIcon,
  CircleStackIcon,
  CubeIcon,
  CurrencyDollarIcon,
  FireIcon,
} from "@heroicons/react/24/outline";

import { BlobIcon } from "~/components/BlobIcon";
import { SectionTabs } from "~/components/Tabs/SectionTabs";
import type { SectionConfig } from "~/components/Tabs/SectionTabs";
import type { StatsSection } from "~/hooks/useStatsSection";
import { useStatsSection } from "~/hooks/useStatsSection";
import type { StatPageName } from "~/routes";
import { BlobSpaceTab } from "./BlobSpaceTab";
import { BlobUsageTab } from "./BlobUsageTab";
import { BlobsTab } from "./BlobsTab";
import { EthPriceTab } from "./EthPriceTab";
import { FeesTab } from "./FeesTab";
import { GasTab } from "./GasTab";
import { TransactionsTab } from "./TransactionsTab";
import type { StatsSectionProps } from "./types";

export type { StatsQuery, StatsSectionProps, StatsVariant } from "./types";

export type StatsSectionConfig = SectionConfig<StatsSectionProps> & {
  /** The detail page of the section. */
  page: StatPageName;
  /** The text under the title of the detail page. */
  description: string;
  /** The ETH price is the same for all the network: no filters. */
  isNetworkWide?: boolean;
};

/** The label, the icon, the component and the detail page of each section. */
export const STATS_SECTIONS: Record<StatsSection, StatsSectionConfig> = {
  blobs: {
    label: "Blobs",
    icon: BlobIcon,
    Component: BlobsTab,
    page: "blobs",
    description:
      "The blobs of each period by rollup and category: their number and their size.",
  },
  usage: {
    label: "Blob Usage",
    icon: CircleStackIcon,
    Component: BlobUsageTab,
    page: "blob-usage",
    description:
      "How full the blobs are: the size of their data after trailing zero bytes are removed, and the number of blobs in each usage size range.",
  },
  space: {
    label: "Blob Space",
    icon: CubeIcon,
    Component: BlobSpaceTab,
    page: "blob-space",
    description:
      "The blocks with blobs, the part of the blob space of the blocks that blobs used, and the gas that blobs saved compared with calldata.",
  },
  transactions: {
    label: "Transactions",
    icon: ArrowsRightLeftIcon,
    Component: TransactionsTab,
    page: "transactions",
    description:
      "The blob transactions of each period, and the new addresses that send and receive them.",
  },
  gas: {
    label: "Gas",
    icon: FireIcon,
    Component: GasTab,
    page: "gas",
    description:
      "The blob gas that blobs used in each period by rollup and category, and the price of blob gas.",
  },
  fees: {
    label: "Fees",
    icon: CurrencyDollarIcon,
    Component: FeesTab,
    page: "fees",
    description:
      "The blob base fees that transactions paid, the fees that blobs saved compared with calldata, and the maximum blob gas fees that senders set.",
  },
  price: {
    label: "ETH Price",
    icon: ArrowTrendingUpIcon,
    Component: EthPriceTab,
    page: "eth-price",
    description: "The price of ETH in USD in each period.",
    isNetworkWide: true,
  },
};

/** The tabs of the stats overview: one section for each group of metrics. */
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
      config={STATS_SECTIONS}
      selected={section}
      onChange={setSection}
      sectionProps={props}
    />
  );
};

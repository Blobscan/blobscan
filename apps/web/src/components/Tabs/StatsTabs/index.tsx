import type { FC } from "react";
import {
  ArrowsRightLeftIcon,
  ArrowTrendingUpIcon,
  CircleStackIcon,
  CubeIcon,
  CurrencyDollarIcon,
  FireIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";

import { BlobIcon } from "~/components/BlobIcon";
import { SectionTabs } from "~/components/Tabs/SectionTabs";
import type { SectionConfig } from "~/components/Tabs/SectionTabs";
import type { StatsSection } from "~/hooks/useStatsSection";
import { useStatsSection } from "~/hooks/useStatsSection";
import { STAT_PAGE_NAMES } from "~/routes";
import type { StatPageName } from "~/routes";
import { AddressesTab } from "./AddressesTab";
import { BlobUsageTab } from "./BlobUsageTab";
import { BlobsTab } from "./BlobsTab";
import { BlocksTab } from "./BlocksTab";
import { EthPriceTab } from "./EthPriceTab";
import { FeesTab } from "./FeesTab";
import { GasTab } from "./GasTab";
import { TransactionsTab } from "./TransactionsTab";
import type { StatsSectionProps } from "./types";

export type { StatsQuery, StatsSectionProps, StatsVariant } from "./types";

export type StatsSectionConfig = SectionConfig<StatsSectionProps> & {
  /** The ETH price is the same for all the network: no filters. */
  isNetworkWide?: boolean;
};

/** The detail page of one chart. */
export type StatsChartPageConfig = {
  /** The section of the chart. Its component shows the chart and its cards. */
  section: StatsSection;
  /**
   * The name of the chart: the last part of the breadcrumb title, and the
   * browser tab title before "Stats".
   */
  label: string;
  /**
   * The text of the SEO meta tags of the page. The page does not show it: the
   * help icons of the cards and of the charts give the visible text.
   */
  description: string;
  /**
   * Hide the category and rollup filters on the page. The page then ignores
   * a filter of the URL. Set it when the filters do not change the chart of
   * the page.
   */
  hideFilters?: boolean;
};

/**
 * The detail page of each chart. A section with one chart has the name of
 * the section, for example "fees". The other pages have the old names of
 * the single chart pages, for example "blob-gas-price".
 */
export const STATS_CHART_PAGES: Record<StatPageName, StatsChartPageConfig> = {
  blobs: {
    section: "blobs",
    label: "Blobs",
    description:
      "The blobs of each period by rollup and category: their number, the number of unique blobs and their size.",
  },
  "total-blob-usage-size": {
    section: "usage",
    label: "Blob Usage",
    description:
      "The size of blob data after trailing zero bytes are removed, in each period by rollup and category.",
  },
  "blob-usage-size-distribution": {
    section: "usage",
    label: "Blob Usage Distribution",
    description:
      "The number of blobs in each usage size range, in each period. The usage size shows how full a blob is.",
  },
  "blob-space-utilization": {
    section: "usage",
    label: "Blob Space Utilization",
    description:
      "The part of the blob space of the blocks that blobs used, in each period, compared with the blob gas target.",
  },
  "total-blocks": {
    section: "blocks",
    label: "Blocks",
    description:
      "The blocks of each period: the blocks that contain blob transactions and the blocks with no blobs.",
    hideFilters: true,
  },
  "avg-blobs-per-block": {
    section: "blocks",
    label: "Avg. Blobs per Block",
    description:
      "The average number of blobs in a block, in each period, compared with the target of the protocol. All the blocks of the period count, with or without blobs.",
    hideFilters: true,
  },
  "avg-blob-txs-per-block": {
    section: "blocks",
    label: "Avg. Blob Txs per Block",
    description:
      "The average number of blob transactions in a block that contains blobs, in each period.",
    hideFilters: true,
  },
  "total-transactions": {
    section: "transactions",
    label: "Transactions",
    description: "The blob transactions of each period by rollup and category.",
  },
  "active-addresses": {
    section: "addresses",
    label: "Active Addresses",
    description:
      "The addresses that send or receive blob transactions in each period: the active senders, the active receivers and the active addresses.",
    hideFilters: true,
  },
  "address-flow": {
    section: "addresses",
    label: "Address Flow",
    description:
      "The new, the returning and the churned addresses of each period, and the net growth.",
    hideFilters: true,
  },
  "total-addresses": {
    section: "addresses",
    label: "Total Addresses",
    description:
      "All the addresses that sent or received a blob transaction until the end of each period.",
    hideFilters: true,
  },
  // The page keeps its old name, so that the old links work.
  "total-unique-addresses": {
    section: "addresses",
    label: "New Senders and Receivers",
    description:
      "The addresses that send and that receive their first blob transaction in each period.",
    hideFilters: true,
  },
  "active-senders": {
    section: "addresses",
    label: "Active Senders",
    description:
      "The addresses that send blob transactions in each period: the senders of the rollups and the other senders.",
  },
  "active-rollups": {
    section: "addresses",
    label: "Active Rollups",
    description: "The rollups with at least one active sender in each period.",
    hideFilters: true,
  },
  "total-blob-gas-used": {
    section: "gas",
    label: "Blob Gas Used",
    description:
      "The blob gas that blobs used in each period by rollup and category.",
    hideFilters: true,
  },
  "total-blob-gas-used-comparison": {
    section: "gas",
    label: "Gas Saved",
    description:
      "The blob gas used, compared with the estimated gas needed to send the same data as calldata, in each period.",
    hideFilters: true,
  },
  "blob-gas-price": {
    section: "gas",
    label: "Blob Gas Price",
    description: "The price of blob gas in each period.",
    hideFilters: true,
  },
  fees: {
    section: "fees",
    label: "Fees",
    description:
      "The fees of blob transactions in each period by fee type: the execution base fees, the priority fees and the blob fees.",
  },
  "total-fees": {
    section: "fees",
    label: "Total Fees",
    description:
      "The total, execution, blob or wasted blob fees of blob transactions in each period by rollup and category.",
  },
  "tx-fees-saved": {
    section: "fees",
    label: "Tx Fees Saved",
    description:
      "The estimated cost to send the blob data as calldata, minus the blob fees, in each period by rollup and category.",
  },
  "avg-fees": {
    section: "fees",
    label: "Avg. Fees",
    description:
      "The average execution fee and blob fee of a blob transaction in each period.",
  },
  "blob-cost-per-kib": {
    section: "fees",
    label: "Blob Cost per KiB",
    description:
      "The blob fee of a KiB of blob data in each period by rollup and category.",
  },
  "blob-fee-headroom": {
    section: "fees",
    label: "Blob Fee Headroom",
    description:
      "The maximum blob fee that senders set, divided by the blob fee that they paid, in each period.",
  },
  "eth-price": {
    section: "price",
    label: "ETH Price",
    description: "The price of ETH in USD in each period.",
  },
};

/** The chart pages of a section, in the order of the section. */
export function getSectionChartPages(section: StatsSection): StatPageName[] {
  return STAT_PAGE_NAMES.filter(
    (name) => STATS_CHART_PAGES[name].section === section
  );
}

/** The label, the icon and the component of each section. */
export const STATS_SECTION_CONFIG: Record<StatsSection, StatsSectionConfig> = {
  blobs: {
    label: "Blobs",
    icon: BlobIcon,
    Component: BlobsTab,
  },
  usage: {
    label: "Blob Usage",
    icon: CircleStackIcon,
    Component: BlobUsageTab,
  },
  blocks: {
    label: "Blocks",
    icon: CubeIcon,
    Component: BlocksTab,
  },
  transactions: {
    label: "Transactions",
    icon: ArrowsRightLeftIcon,
    Component: TransactionsTab,
  },
  addresses: {
    label: "Addresses",
    icon: UsersIcon,
    Component: AddressesTab,
  },
  gas: {
    label: "Gas",
    icon: FireIcon,
    Component: GasTab,
  },
  fees: {
    label: "Fees",
    icon: CurrencyDollarIcon,
    Component: FeesTab,
  },
  price: {
    label: "ETH Price",
    icon: ArrowTrendingUpIcon,
    Component: EthPriceTab,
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
      config={STATS_SECTION_CONFIG}
      selected={section}
      onChange={setSection}
      sectionProps={props}
    />
  );
};

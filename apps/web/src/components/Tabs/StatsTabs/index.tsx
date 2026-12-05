import type { FC } from "react";
import {
  ArrowsRightLeftIcon,
  ArrowTrendingUpIcon,
  CircleStackIcon,
  CurrencyDollarIcon,
  GlobeAltIcon,
} from "@heroicons/react/24/outline";

import { z } from "@blobscan/zod";

import { BlobIcon } from "~/components/BlobIcon";
import { TabsBase } from "~/components/Tabs/TabsBase";
import { useUrlState } from "~/hooks/useUrlState";
import type { RenderableIcon } from "~/types/icons";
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
const SECTIONS: Record<
  StatsSection,
  { label: string; icon: RenderableIcon; Component: FC<StatsSectionProps> }
> = {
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

// An unknown value, for example a section of the old page, selects the
// first section. Without the catch, the URL state is never ready.
const sectionParamsSchema = z.object({
  section: z.enum(STATS_SECTIONS).optional().catch(undefined),
});

/** Gives the sections that the network has: only mainnet has an ETH price. */
export function getStatsSections(isMainnet?: boolean): StatsSection[] {
  return STATS_SECTIONS.filter((s) => s !== "price" || isMainnet === true);
}

/** The selected section of the stats page, from the URL. */
export function useStatsSection(isMainnet?: boolean) {
  const { state, updateState, isReady } = useUrlState(sectionParamsSchema);
  const requested = state?.section ?? DEFAULT_SECTION;
  const section = getStatsSections(isMainnet).includes(requested)
    ? requested
    : DEFAULT_SECTION;

  return {
    section,
    setSection: (value: StatsSection) =>
      updateState({
        section: value !== DEFAULT_SECTION ? value : undefined,
      }),
    isReady,
  };
}

/** The tabs of the stats page: one section for each group of metrics. */
export const StatsTabs: FC<StatsSectionProps> = function (props) {
  const { section, setSection, isReady } = useStatsSection(props.isMainnet);

  // Wait for the URL selection before the tab bar sets its first position.
  if (!isReady) {
    return null;
  }

  return (
    <TabsBase
      fullWidth
      selected={section}
      onChange={setSection}
      tabs={getStatsSections(props.isMainnet).map((value) => {
        const { label, icon, Component } = SECTIONS[value];

        return { value, label, icon, content: <Component {...props} /> };
      })}
    />
  );
};

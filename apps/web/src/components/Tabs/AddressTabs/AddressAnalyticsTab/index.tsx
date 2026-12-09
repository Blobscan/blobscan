import type { FC } from "react";
import { useMemo } from "react";
import {
  ArrowsRightLeftIcon,
  CalendarDaysIcon,
  CircleStackIcon,
  CurrencyDollarIcon,
  GlobeAltIcon,
} from "@heroicons/react/24/outline";

import type { MetricsGranularity, TimeFrame } from "@blobscan/zod";

import { BlobIcon } from "~/components/BlobIcon";
import {
  getGranularityOption,
  getTimeFrameOption,
  GranularitySelector,
  TimeFrameSelector,
} from "~/components/Selectors";
import { SectionTabs } from "~/components/Tabs/SectionTabs";
import type { SectionConfig } from "~/components/Tabs/SectionTabs";
import { api } from "~/api-client";
import { useIsMainnet } from "~/hooks/useIsMainnet";
import { useSectionParam } from "~/hooks/useSectionParam";
import { useUrlState } from "~/hooks/useUrlState";
import {
  granularityParamSchema,
  timeFrameParamSchema,
} from "~/schemas/filters";
import type { ChartTimeFrame } from "~/schemas/filters";
import { getTimeFrameGranularities } from "~/utils";
import { ActivityTab } from "./ActivityTab";
import { BlobUsageTab } from "./BlobUsageTab";
import { BlobsTab } from "./BlobsTab";
import { FeesTab } from "./FeesTab";
import { NetworkTab } from "./NetworkTab";
import { TransactionsTab } from "./TransactionsTab";
import { getMainRole, getShownRoles } from "./helpers/roles";
import type { AddressRole, AnalyticsSectionProps } from "./types";

export const ADDRESS_SECTIONS = [
  "activity",
  "transactions",
  "blobs",
  "usage",
  "fees",
  "network",
] as const;

export type AddressSection = (typeof ADDRESS_SECTIONS)[number];

const controlParamsSchema = timeFrameParamSchema.merge(granularityParamSchema);

// The address analytics show one year by default. Its default granularity is
// a week.
const DEFAULT_TIME_FRAME: ChartTimeFrame = "365d";

/** The label, the icon and the component of each section. ADDRESS_SECTIONS gives the order. */
const SECTIONS: Record<AddressSection, SectionConfig<AnalyticsSectionProps>> = {
  activity: {
    label: "Activity",
    icon: CalendarDaysIcon,
    Component: ActivityTab,
  },
  transactions: {
    label: "Transactions",
    icon: ArrowsRightLeftIcon,
    Component: TransactionsTab,
  },
  blobs: { label: "Blobs", icon: BlobIcon, Component: BlobsTab },
  usage: {
    label: "Blob Usage",
    icon: CircleStackIcon,
    Component: BlobUsageTab,
  },
  fees: { label: "Fees", icon: CurrencyDollarIcon, Component: FeesTab },
  network: { label: "Network", icon: GlobeAltIcon, Component: NetworkTab },
};

// The charts show stacked bars. They use the granularity rules of the stats
// charts by category and rollup: for example, `All` allows weeks, months and
// years.
const GRANULARITY_RULES = { isCategorized: true } as const;

/**
 * Returns the granularity of the cards: hours for `1d` and `7d`, and days
 * for the other time frames. The daily cards need hours or days.
 */
function getCardGranularity(timeFrame: TimeFrame): MetricsGranularity {
  return timeFrame === "1d" || timeFrame === "7d" ? "hour" : "day";
}

export type AddressAnalyticsTabProps = {
  address: string;
};

/**
 * The Analytics tab of the address page: one section for each group of
 * metrics. Each section has its own file with its cards and its charts.
 */
export const AddressAnalyticsTab: FC<AddressAnalyticsTabProps> = function ({
  address,
}) {
  const { state, updateState, isReady } = useUrlState(controlParamsSchema);
  const isMainnet = useIsMainnet();
  const showUsd = isMainnet === true;
  const timeFrame = state?.timeFrame ?? DEFAULT_TIME_FRAME;
  const { options: granularities, default: defaultGranularity } =
    getTimeFrameGranularities(timeFrame, GRANULARITY_RULES);
  // The URL can have a granularity that the time frame does not allow. Then
  // the charts use the default granularity of the time frame.
  const granularity =
    state?.granularity && granularities.includes(state.granularity)
      ? state.granularity
      : defaultGranularity;
  const {
    section,
    setSection,
    isReady: isSectionReady,
  } = useSectionParam(ADDRESS_SECTIONS, { defaultSection: "activity" });
  const enabled = isReady && !!address;
  const queryOpts = { enabled, refetchOnWindowFocus: false };

  const overall = api.address.getOverall.useQuery(
    { address, timeFrame },
    queryOpts
  );
  const cardTimeseries = api.address.getTimeseries.useQuery(
    {
      address,
      timeFrame,
      granularity: getCardGranularity(timeFrame),
      includeCurrentPeriod: "true",
    },
    queryOpts
  );
  // When the two granularities are the same, this is the same query as the
  // one above.
  const chartTimeseries = api.address.getTimeseries.useQuery(
    { address, timeFrame, granularity, includeCurrentPeriod: "true" },
    queryOpts
  );
  // Some cards use all the time. With the "All" time frame, this is the same
  // query as the one above.
  const allTimeOverall = api.address.getOverall.useQuery(
    { address, timeFrame: "All" },
    queryOpts
  );

  const data = overall.data?.data;
  const roles = useMemo(
    () =>
      data
        ? getShownRoles({
            sentTotalTransactions: data.sent.totalTransactions,
            receivedTotalTransactions: data.received.totalTransactions,
            selfTotalTransactions: data.selfTotalTransactions,
          })
        : (["sent"] as AddressRole[]),
    [data]
  );

  const sectionProps: AnalyticsSectionProps = {
    address,
    overall: data,
    allTimeOverall: allTimeOverall.data?.data,
    cardTimeseries: cardTimeseries.data?.data,
    chartTimeseries: chartTimeseries.data?.data,
    isChartTimeseriesLoading: chartTimeseries.isLoading,
    roles,
    mainRole: data ? getMainRole(roles, data).main : undefined,
    showUsd,
    timeControls: (
      <div className="flex flex-row gap-2">
        <div className="w-20 shrink-0 sm:w-24">
          <TimeFrameSelector
            selected={getTimeFrameOption(timeFrame)}
            onChange={({ value }) => {
              const next = getTimeFrameGranularities(value, GRANULARITY_RULES);
              const selected = state?.granularity;

              // Keep the granularity of the URL when the new time frame
              // allows it. Without a granularity in the URL, the new time
              // frame uses its default granularity. The URL does not keep a
              // default granularity.
              updateState({
                timeFrame: value,
                granularity:
                  selected &&
                  next.options.includes(selected) &&
                  selected !== next.default
                    ? selected
                    : undefined,
              });
            }}
          />
        </div>
        <div className="w-28">
          <GranularitySelector
            granularities={granularities}
            selected={getGranularityOption(granularity)}
            onChange={({ value }) =>
              updateState({
                granularity: value !== defaultGranularity ? value : undefined,
              })
            }
            disabled={granularities.length < 2}
          />
        </div>
      </div>
    ),
    enabled,
  };

  // Wait for the URL selection before the section bar sets its first position.
  if (!isReady || !isSectionReady) {
    return null;
  }

  return (
    <SectionTabs
      sections={ADDRESS_SECTIONS}
      config={SECTIONS}
      selected={section}
      onChange={setSection}
      sectionProps={sectionProps}
    />
  );
};

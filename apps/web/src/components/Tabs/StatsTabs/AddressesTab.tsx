import type { FC, ReactNode } from "react";
import { useMemo, useState } from "react";

import type { TimeFrame } from "@blobscan/zod";
import { z } from "@blobscan/zod";

import { DEFAULT_CHART_TIME_FRAME } from "~/components/Selectors";
import { ChartMetricSelect } from "~/components/Selects";
import type { ChartMetricOption } from "~/components/Selects";
import { ActiveAddressesChart } from "~/components/TimeseriesCharts/ActiveAddressesChart";
import { ActiveRollupsChart } from "~/components/TimeseriesCharts/ActiveRollupsChart";
import { ActiveSendersChart } from "~/components/TimeseriesCharts/ActiveSendersChart";
import { AddressFlowChart } from "~/components/TimeseriesCharts/AddressFlowChart";
import { TotalAddressesChart } from "~/components/TimeseriesCharts/TotalAddressesChart";
import { TotalUniqueAddressesChart } from "~/components/TimeseriesCharts/TotalUniqueAddressesChart";
import {
  DEFAULT_NETWORK_ADDRESS_ROLE,
  NETWORK_ADDRESS_ROLE_CONFIG,
  NETWORK_ADDRESS_ROLES,
} from "~/components/TimeseriesCharts/address-roles";
import type { NetworkAddressRole } from "~/components/TimeseriesCharts/address-roles";
import { api } from "~/api-client";
import { useTimeseriesQuery } from "~/hooks/useTimeseriesQuery";
import { useUrlState } from "~/hooks/useUrlState";
import { timeFrameParamSchema } from "~/schemas/filters";
import {
  getDetailAddressCards,
  getOverviewAddressCards,
  isQueryLoading,
  OVERVIEW_RECENT,
} from "./helpers/address-cards";
import { markNetworkWide } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { combineRollups } from "./helpers/datasets";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsQuery, StatsSectionProps, StatsVariant } from "./types";

/** The time frame of the cards of the overview: all time. */
const OVERVIEW_TIME_FRAME: TimeFrame = "All";

/** The text of each role in the role selector. */
const ROLE_DESCRIPTIONS: Record<NetworkAddressRole, string> = {
  addresses: "Senders and receivers",
  senders: "Sent a transaction",
  receivers: "Received a transaction",
};

const ROLE_OPTIONS: readonly ChartMetricOption<NetworkAddressRole>[] =
  NETWORK_ADDRESS_ROLES.map((role) => ({
    value: role,
    label: NETWORK_ADDRESS_ROLE_CONFIG[role].label,
    description: ROLE_DESCRIPTIONS[role],
  }));

/**
 * The metrics of the daily average of the overview: the active addresses of
 * each role in each day.
 */
const DAILY_ACTIVE_METRICS = [
  NETWORK_ADDRESS_ROLE_CONFIG.addresses.metrics.active,
  NETWORK_ADDRESS_ROLE_CONFIG.senders.metrics.active,
  NETWORK_ADDRESS_ROLE_CONFIG.receivers.metrics.active,
] as const;

// An unknown role selects the default role.
const paramsSchema = timeFrameParamSchema.merge(
  z.object({
    role: z.enum(NETWORK_ADDRESS_ROLES).optional().catch(undefined),
  })
);

/** The query of a link to a detail page for a role. */
function getRoleQuery(role: NetworkAddressRole) {
  // The default role is not in the URL.
  return { role: role !== DEFAULT_NETWORK_ADDRESS_ROLE ? role : undefined };
}

/**
 * The selected role and the time frame of the cards. The detail page keeps
 * the role in the URL, the same as the other chart filters, and its cards
 * are of the time frame of the URL. The overview keeps the role in the state
 * of the section, its links give it to the detail pages, and its cards are
 * of all time.
 */
function useAddressesSelection(variant: StatsVariant) {
  const [stateRole, setStateRole] = useState<NetworkAddressRole>(
    DEFAULT_NETWORK_ADDRESS_ROLE
  );
  const { state, updateState, isReady } = useUrlState(paramsSchema);

  if (variant === "overview") {
    return {
      role: stateRole,
      setRole: setStateRole,
      timeFrame: OVERVIEW_TIME_FRAME,
      isReady: true,
    };
  }

  return {
    role: state?.role ?? DEFAULT_NETWORK_ADDRESS_ROLE,
    setRole: (role: NetworkAddressRole) => updateState(getRoleQuery(role)),
    timeFrame: state?.timeFrame ?? DEFAULT_CHART_TIME_FRAME,
    isReady,
  };
}

/**
 * The header controls of a chart that the role changes: the role selector,
 * then the other header controls.
 */
function withRoleSelect(
  headerControls: ReactNode,
  role: NetworkAddressRole,
  onRoleChange: (role: NetworkAddressRole) => void
) {
  return (
    <div className="flex items-center gap-3">
      <ChartMetricSelect
        options={ROLE_OPTIONS}
        value={role}
        onChange={onRoleChange}
        aria-label="Select the address role"
      />
      {headerControls}
    </div>
  );
}

type AddressesChartsOptions = {
  section: StatsSectionProps;
  /** The active senders of each category. */
  activeSenders: StatsQuery;
  role: NetworkAddressRole;
  onRoleChange: (role: NetworkAddressRole) => void;
};

/** The charts of the tab, each one with its detail page. */
function getAddressesCharts({
  section: { variant, global },
  activeSenders,
  role,
  onRoleChange,
}: AddressesChartsOptions): Pick<StatsChartView, "page" | "chart">[] {
  // The charts that the role changes have the role selector before their
  // other header controls. The link to their detail page keeps the role.
  const buildRoleChartProps = (page: "address-flow" | "total-addresses") => {
    const { headerControls, ...chartProps } = buildChartProps(
      variant,
      global,
      page,
      { query: getRoleQuery(role) }
    );

    return {
      ...chartProps,
      role,
      headerControls: withRoleSelect(headerControls, role, onRoleChange),
    };
  };

  return [
    {
      page: "active-addresses",
      chart: (
        <ActiveAddressesChart
          {...buildChartProps(variant, global, "active-addresses")}
        />
      ),
    },
    {
      page: "address-flow",
      chart: <AddressFlowChart {...buildRoleChartProps("address-flow")} />,
    },
    {
      page: "total-addresses",
      chart: (
        <TotalAddressesChart {...buildRoleChartProps("total-addresses")} />
      ),
    },
    {
      page: "total-unique-addresses",
      chart: (
        <TotalUniqueAddressesChart
          {...buildChartProps(variant, global, "total-unique-addresses")}
        />
      ),
    },
    {
      page: "active-senders",
      chart: (
        <ActiveSendersChart
          {...buildChartProps(variant, activeSenders, "active-senders")}
        />
      ),
    },
    {
      page: "active-rollups",
      chart: (
        <ActiveRollupsChart
          {...buildChartProps(variant, global, "active-rollups")}
        />
      ),
    },
  ];
}

/**
 * The addresses of the network: the active, the new, the churned and the
 * total senders, receivers and addresses, and the active rollups. The Address
 * Flow and the Total Addresses charts have a role selector in their header.
 * The two selectors show the same role. It sets the role of these charts and
 * of the cards, but not of the Active Rollups card. Only the Active Senders
 * chart has values by rollup and category.
 */
export const AddressesTab: FC<StatsSectionProps> = function (props) {
  const { variant, isFiltered } = props;
  const isOverview = variant === "overview";
  const { role, setRole, timeFrame, isReady } = useAddressesSelection(variant);
  // The timeseries cannot give these values: a sum of the periods counts an
  // address one time for each period.
  const activity = api.stats.getAddressActivity.useQuery(
    { timeFrame },
    {
      enabled: isReady,
      refetchOnWindowFocus: false,
      select: ({ data }) => data,
    }
  );
  const recentActivity = api.stats.getAddressActivity.useQuery(
    { timeFrame: OVERVIEW_RECENT.timeFrame },
    {
      enabled: isOverview,
      refetchOnWindowFocus: false,
      select: ({ data }) => data,
    }
  );
  // The charts of the overview show only the last days, so the daily average
  // of the recent time frame has its own query.
  const dailyQuery = useTimeseriesQuery({
    metrics: [...DAILY_ACTIVE_METRICS],
    timeFrame: OVERVIEW_RECENT.timeFrame,
    granularity: "day",
    enabled: isOverview,
  });
  // The Active Senders chart shows the rollups as one series.
  const { datasets: categorizedDatasets, isLoading: isCategorizedLoading } =
    props.categorized;
  const activeSenders = useMemo(
    () => ({
      datasets: combineRollups(categorizedDatasets, [
        ...ActiveSendersChart.requiredMetrics,
      ]),
      isLoading: isCategorizedLoading,
    }),
    [categorizedDatasets, isCategorizedLoading]
  );
  const cardsOptions = { section: props, role, activity };
  const overviewCards = isOverview
    ? getOverviewAddressCards({
        ...cardsOptions,
        recentActivity,
        daily: {
          datasets: dailyQuery.data,
          isLoading: isQueryLoading(dailyQuery),
        },
      })
    : [];
  // The layout shows the cards in the order of the views, so the first view
  // gets all the cards of the overview. The filters do not change the
  // address cards.
  const views: StatsChartView[] = getAddressesCharts({
    section: props,
    activeSenders,
    role,
    onRoleChange: setRole,
  }).map((view, i) => ({
    ...view,
    cards: (isOverview
      ? i === 0
        ? overviewCards
        : []
      : getDetailAddressCards({ ...cardsOptions, timeFrame }, view.page)
    ).map((card) => markNetworkWide(card, isFiltered)),
  }));

  return (
    <StatsViewsLayout
      section={props}
      views={views}
      // With more bar cards on a line, the legend of the distribution bar
      // does not fit.
      maxBarCardsPerLine={2}
      isLoading={
        !props.metrics ||
        props.global.isLoading ||
        isQueryLoading(activity) ||
        (isOverview && isQueryLoading(recentActivity))
      }
    />
  );
};

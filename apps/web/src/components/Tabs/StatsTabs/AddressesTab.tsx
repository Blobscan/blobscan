import type { FC, ReactNode } from "react";
import { useState } from "react";

import type { AppRouterOutputs } from "@blobscan/api";
import type { TimeFrame } from "@blobscan/zod";
import { z } from "@blobscan/zod";

import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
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
import { toSingleDataset } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import { api } from "~/api-client";
import { useTimeseriesQuery } from "~/hooks/useTimeseriesQuery";
import { useUrlState } from "~/hooks/useUrlState";
import type { StatPageName } from "~/routes";
import { timeFrameParamSchema } from "~/schemas/filters";
import { formatNumber } from "~/utils";
import { markNetworkWide } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { getLatestPeriodValue, getPeriodAverage } from "./helpers/periods";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsSectionProps, StatsVariant } from "./types";

type AddressActivity = AppRouterOutputs["stats"]["getAddressActivity"]["data"];

/** The time frame of the cards of the overview: all time. */
const OVERVIEW_TIME_FRAME: TimeFrame = "All";

/**
 * The time frame of the unique active and the new addresses cards of the
 * overview. For all time, these values are the total addresses.
 */
const OVERVIEW_RECENT = {
  timeFrame: "30d",
  /** The mark of the time frame in the name of a card. */
  label: "30D",
  /** The time frame in a sentence. */
  text: "the last 30 days",
} as const satisfies { timeFrame: TimeFrame; label: string; text: string };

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
 * The metrics of the daily averages: the active addresses of each role in
 * each day.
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

/** A value that loads is undefined. A value that is not known is null. */
function cardValue(value: number | undefined, isUnknown: boolean) {
  return value ?? (isUnknown ? null : undefined);
}

/**
 * A sentence for the description of a card of new addresses. The glossary
 * definition of a new receiver does not include the self-sends.
 */
function getNewAddressesNote(role: NetworkAddressRole) {
  return role === "receivers"
    ? " A self-send does not make an address a receiver."
    : "";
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

type AddressesCardsOptions = {
  section: StatsSectionProps;
  role: NetworkAddressRole;
  timeFrame: TimeFrame;
  /** The address activity of the time frame of the cards. */
  activity?: AddressActivity;
  /** True when the address activity is not available. */
  isActivityError: boolean;
  /** The address activity of the recent time frame of the overview. */
  recentActivity?: AddressActivity;
  isRecentActivityError: boolean;
  /**
   * The active addresses of each day: of the time frame on a detail page,
   * and of the recent time frame on the overview.
   */
  dailyDataset?: TimeseriesDataset;
  isDailyLoading: boolean;
};

/**
 * The cards of the tab. The overview shows its cards in the order of
 * `overview`. A detail page shows the cards of its page.
 */
function getAddressesCards({
  section: { variant, metrics, global },
  role,
  timeFrame,
  activity,
  isActivityError,
  recentActivity,
  isRecentActivityError,
  dailyDataset,
  isDailyLoading,
}: AddressesCardsOptions): {
  overview: MetricsSectionCard[];
  detail: Partial<Record<StatPageName, MetricsSectionCard[]>>;
} {
  const isDetail = variant === "detail";
  const timeFrameText = isDetail ? "in the time frame" : "for all time";
  const activityValue = (value?: number) => cardValue(value, isActivityError);
  const dailyAverage = (activeRole: NetworkAddressRole) => {
    const average = getPeriodAverage(
      dailyDataset,
      NETWORK_ADDRESS_ROLE_CONFIG[activeRole].metrics.active
    );

    return {
      secondaryValue:
        average !== undefined
          ? `${formatNumber(Math.round(average))} daily average`
          : undefined,
      isSecondaryValueLoading: isDailyLoading,
    };
  };
  const dailyAverageText = (noun: string) =>
    `The text under the value shows the average number of active ${noun} in one day.`;

  const {
    label,
    noun,
    metrics: roleMetrics,
  } = NETWORK_ADDRESS_ROLE_CONFIG[role];

  const totalCard: MetricsSectionCard = {
    name: `Total ${label}`,
    description: `All the ${noun} with at least one blob transaction. The time frame does not change this value.`,
    metric: {
      primary: {
        // The detail page has no all-time metrics. The total of the last
        // period of the chart is the same value.
        value: isDetail
          ? cardValue(
              getLatestPeriodValue(
                toSingleDataset(global.datasets),
                roleMetrics.total
              ),
              !global.isLoading
            )
          : metrics?.[roleMetrics.total],
      },
    },
  };
  const uniqueActiveCard = (
    activeRole: NetworkAddressRole
  ): MetricsSectionCard => {
    const config = NETWORK_ADDRESS_ROLE_CONFIG[activeRole];

    return {
      name: `Unique Active ${config.label}`,
      description: `The ${
        config.noun
      } with at least one blob transaction in the time frame. Each one counts one time. ${dailyAverageText(
        config.noun
      )}`,
      metric: {
        primary: {
          value: activityValue(activity?.[activeRole].uniqueActive),
        },
      },
      ...dailyAverage(activeRole),
    };
  };
  const recentCardValue = (value?: number) => ({
    primary: { value: cardValue(value, isRecentActivityError) },
  });
  const recentUniqueActiveCard: MetricsSectionCard = {
    name: `Unique Active ${label} (${OVERVIEW_RECENT.label})`,
    description: `The ${noun} with at least one blob transaction in ${
      OVERVIEW_RECENT.text
    }. Each one counts one time. ${dailyAverageText(noun)}`,
    metric: recentCardValue(recentActivity?.[role].uniqueActive),
    ...dailyAverage(role),
  };
  const recentNewCard: MetricsSectionCard = {
    name: `New ${label} (${OVERVIEW_RECENT.label})`,
    description: `The ${noun} with their first blob transaction in ${
      OVERVIEW_RECENT.text
    }.${getNewAddressesNote(role)}`,
    metric: recentCardValue(recentActivity?.[role].new),
  };
  const newCard = (newRole: NetworkAddressRole): MetricsSectionCard => {
    const config = NETWORK_ADDRESS_ROLE_CONFIG[newRole];

    return {
      name: `New ${config.label}`,
      description: `The ${
        config.noun
      } with their first blob transaction in the time frame.${getNewAddressesNote(
        newRole
      )}`,
      metric: { primary: { value: activityValue(activity?.[newRole].new) } },
    };
  };
  // With one day, the value is from 1 to 2 only.
  const avgActiveDaysCards: MetricsSectionCard[] =
    timeFrame !== "1d"
      ? [
          {
            name: "Avg. Active Days",
            description: `The average number of days on which one of the active ${noun} has a blob transaction, ${timeFrameText}.`,
            metric: {
              primary: {
                value: activityValue(activity?.[role].avgActiveDays),
                unit: "days",
                numberFormatOpts: { maximumFractionDigits: 1 },
              },
            },
          },
        ]
      : [];
  const activeRollupsCard: MetricsSectionCard = {
    name: "Active Rollups",
    description: `The rollups with at least one active sender ${timeFrameText}.`,
    metric: { primary: { value: activityValue(activity?.activeRollups) } },
  };

  return {
    // The total is first.
    overview: [
      totalCard,
      recentUniqueActiveCard,
      recentNewCard,
      ...avgActiveDaysCards,
      activeRollupsCard,
    ],
    detail: {
      // The chart of this page has no role selector: one card for each line
      // of the chart.
      "active-addresses": [
        ...NETWORK_ADDRESS_ROLES.map(uniqueActiveCard),
        ...avgActiveDaysCards,
      ],
      "address-flow": [newCard(role)],
      "total-addresses": [totalCard],
      "total-unique-addresses": [newCard("senders"), newCard("receivers")],
      "active-senders": [uniqueActiveCard("senders")],
      "active-rollups": [activeRollupsCard],
    },
  };
}

type AddressesChartsOptions = {
  section: StatsSectionProps;
  role: NetworkAddressRole;
  onRoleChange: (role: NetworkAddressRole) => void;
};

/** The charts of the tab, each one with its detail page. */
function getAddressesCharts({
  section: { variant, categorized, global },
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
          {...buildChartProps(variant, categorized, "active-senders")}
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
  const { data: activity, isError: isActivityError } =
    api.stats.getAddressActivity.useQuery(
      { timeFrame },
      {
        enabled: isReady,
        refetchOnWindowFocus: false,
        select: ({ data }) => data,
      }
    );
  const { data: recentActivity, isError: isRecentActivityError } =
    api.stats.getAddressActivity.useQuery(
      { timeFrame: OVERVIEW_RECENT.timeFrame },
      {
        enabled: isOverview,
        refetchOnWindowFocus: false,
        select: ({ data }) => data,
      }
    );
  // The periods of the charts can be hours, weeks or months, so the daily
  // averages have their own query. One day has no closed daily period.
  const dailyTimeFrame = isOverview ? OVERVIEW_RECENT.timeFrame : timeFrame;
  const isDailyEnabled = isReady && dailyTimeFrame !== "1d";
  const { data: dailyDatasets, isError: isDailyError } = useTimeseriesQuery({
    metrics: [...DAILY_ACTIVE_METRICS],
    timeFrame: dailyTimeFrame,
    granularity: "day",
    enabled: isDailyEnabled,
  });

  const cards = getAddressesCards({
    section: props,
    role,
    timeFrame,
    activity,
    isActivityError,
    recentActivity,
    isRecentActivityError,
    dailyDataset: toSingleDataset(dailyDatasets),
    isDailyLoading:
      isDailyEnabled && dailyDatasets === undefined && !isDailyError,
  });
  // The layout shows the cards in the order of the views, so the first view
  // gets all the cards of the overview. The filters do not change the
  // address cards.
  const views: StatsChartView[] = getAddressesCharts({
    section: props,
    role,
    onRoleChange: setRole,
  }).map((view, i) => ({
    ...view,
    cards: (isOverview
      ? i === 0
        ? cards.overview
        : []
      : cards.detail[view.page] ?? []
    ).map((card) => markNetworkWide(card, isFiltered)),
  }));
  const isActivityLoading = activity === undefined && !isActivityError;
  const isRecentActivityLoading =
    isOverview && recentActivity === undefined && !isRecentActivityError;

  return (
    <StatsViewsLayout
      section={props}
      views={views}
      isLoading={
        !props.metrics ||
        props.global.isLoading ||
        isActivityLoading ||
        isRecentActivityLoading
      }
    />
  );
};

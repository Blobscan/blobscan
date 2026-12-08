import type { FC, ReactNode } from "react";
import { useState } from "react";

import type { AppRouterOutputs } from "@blobscan/api";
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
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import { api } from "~/api-client";
import { useUrlState } from "~/hooks/useUrlState";
import { timeFrameParamSchema } from "~/schemas/filters";
import type { TimeseriesMetric } from "~/types";
import { formatNumber } from "~/utils";
import { markNetworkWide } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { getPeriodName } from "./helpers/periods";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsSectionProps, StatsVariant } from "./types";

type AddressActivity = AppRouterOutputs["stats"]["getAddressActivity"]["data"];

/** The time frame of the cards of the overview: all time. */
const OVERVIEW_TIME_FRAME: TimeFrame = "All";

/**
 * The time frame of the active and the new addresses cards of the overview.
 * For all time, these values are the total addresses.
 */
const OVERVIEW_RECENT_TIME_FRAME: TimeFrame = "30d";
const OVERVIEW_RECENT_LABEL = "30D";
const OVERVIEW_RECENT_TEXT = "the last 30 days";

const ROLE_OPTIONS: readonly ChartMetricOption<NetworkAddressRole>[] = [
  {
    value: "addresses",
    label: "Addresses",
    description: "Senders and receivers",
  },
  { value: "senders", label: "Senders", description: "Sent a transaction" },
  {
    value: "receivers",
    label: "Receivers",
    description: "Received a transaction",
  },
];

// An unknown role selects the default role.
const paramsSchema = timeFrameParamSchema.merge(
  z.object({
    role: z.enum(NETWORK_ADDRESS_ROLES).optional().catch(undefined),
  })
);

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
    // The default role is not in the URL.
    setRole: (role: NetworkAddressRole) =>
      updateState({
        role: role !== DEFAULT_NETWORK_ADDRESS_ROLE ? role : undefined,
      }),
    timeFrame: state?.timeFrame ?? DEFAULT_CHART_TIME_FRAME,
    isReady,
  };
}

/** The query of a link to a detail page for a role. */
function getRoleQuery(role: NetworkAddressRole) {
  return { role: role !== DEFAULT_NETWORK_ADDRESS_ROLE ? role : undefined };
}

type Source = Record<string, unknown[] | undefined>;

function isPresent(value: unknown) {
  return value !== null && value !== undefined;
}

function toSingle(datasets?: TimeseriesDataset | TimeseriesDataset[]) {
  return Array.isArray(datasets) ? datasets[0] : datasets;
}

/**
 * The mean of a metric in the closed periods of a dataset. The current
 * period is not complete, so it is not used.
 */
function getPeriodAverage(
  dataset: TimeseriesDataset | undefined,
  metric: TimeseriesMetric
): number | undefined {
  if (!dataset) {
    return undefined;
  }

  const source = dataset.source as unknown as Source;
  const currentPeriodTime = dataset.currentPeriod?.timestamp
    ? new Date(dataset.currentPeriod.timestamp).getTime()
    : undefined;
  const values = (source[metric] ?? []).filter(
    (value, i) =>
      isPresent(value) &&
      new Date(source.timestamp?.[i] as Date).getTime() !== currentPeriodTime
  );

  return values.length
    ? values.reduce<number>((acc, value) => acc + Number(value), 0) /
        values.length
    : undefined;
}

/** The value of a metric in the last period of a dataset that has it. */
function getLatestValue(
  dataset: TimeseriesDataset | undefined,
  metric: TimeseriesMetric
): number | undefined {
  const values = (dataset?.source as unknown as Source | undefined)?.[metric];
  const latest = [...(values ?? [])].reverse().find(isPresent);

  return isPresent(latest) ? Number(latest) : undefined;
}

/** A value that loads is undefined. A value that is not known is null. */
function cardValue(value: number | undefined, isUnknown: boolean) {
  return value ?? (isUnknown ? null : undefined);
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

/** The name of a card of the recent time frame of the overview. */
function getRecentCardName(name: string) {
  return `${name} (${OVERVIEW_RECENT_LABEL})`;
}

/** The order of the cards of the overview for a role: the total is first. */
function getOverviewCardOrder(role: NetworkAddressRole) {
  const { label } = NETWORK_ADDRESS_ROLE_CONFIG[role];

  return [
    `Total ${label}`,
    getRecentCardName(`Active ${label}`),
    getRecentCardName(`New ${label}`),
    "Avg. Active Days",
    "Active Rollups",
  ];
}

/**
 * Puts the cards of the overview in the order of `getOverviewCardOrder`. The
 * layout shows the cards in the order of the views, so the first view gets
 * all the cards.
 */
function orderOverviewCards(
  views: StatsChartView[],
  role: NetworkAddressRole
): StatsChartView[] {
  const order = getOverviewCardOrder(role);
  const cards = views
    .flatMap((view) => view.cards)
    .sort(
      (a, b) =>
        order.indexOf(a.name as string) - order.indexOf(b.name as string)
    );

  return views.map((view, i) => ({ ...view, cards: i === 0 ? cards : [] }));
}

type AddressesViewsOptions = {
  section: StatsSectionProps;
  role: NetworkAddressRole;
  onRoleChange: (role: NetworkAddressRole) => void;
  timeFrame: TimeFrame;
  activity?: AddressActivity;
  /** True when the address activity is not available. */
  isActivityError: boolean;
  /** The address activity of the recent time frame of the overview. */
  recentActivity?: AddressActivity;
  isRecentActivityError: boolean;
};

function getAddressesViews({
  section: { variant, metrics, categorized, global, isFiltered },
  role,
  onRoleChange,
  timeFrame,
  activity,
  isActivityError,
  recentActivity,
  isRecentActivityError,
}: AddressesViewsOptions): StatsChartView[] {
  const {
    label,
    noun,
    metrics: roleMetrics,
  } = NETWORK_ADDRESS_ROLE_CONFIG[role];
  const roleActivity = activity?.[role];
  const isDetail = variant === "detail";
  const globalDataset = toSingle(global.datasets);
  const activityValue = (value?: number) => cardValue(value, isActivityError);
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
  // The filters do not change the address cards.
  const detailCards = (cards: StatsChartView["cards"]) =>
    isDetail ? cards.map((card) => markNetworkWide(card, isFiltered)) : [];
  // For all time, the active and the new addresses are the total addresses,
  // so the overview shows them for a recent time frame. They are of the
  // selected role.
  const overviewRecentCard = (
    name: string,
    description: string,
    value?: number
  ): StatsChartView["cards"] =>
    isDetail
      ? []
      : [
          markNetworkWide(
            {
              name: getRecentCardName(name),
              description,
              metric: {
                primary: { value: cardValue(value, isRecentActivityError) },
              },
            },
            isFiltered
          ),
        ];

  return [
    {
      page: "active-addresses",
      cards: [
        // The chart of the detail page has no role selector: one card for
        // each line of the chart.
        ...detailCards(
          NETWORK_ADDRESS_ROLES.map((activeRole) => {
            const config = NETWORK_ADDRESS_ROLE_CONFIG[activeRole];
            const periodAverage = getPeriodAverage(
              globalDataset,
              config.metrics.active
            );

            return {
              name: `Active ${config.label}`,
              description: `The ${config.noun} with at least one blob transaction in the time frame. Each one counts one time. The text under the value shows the average number of active ${config.noun} in one period of the time frame.`,
              metric: {
                primary: {
                  value: activityValue(activity?.[activeRole].uniqueActive),
                },
              },
              secondaryValue:
                periodAverage !== undefined
                  ? `${formatNumber(Math.round(periodAverage))} ${getPeriodName(
                      globalDataset?.granularity
                    )} average`
                  : undefined,
              isSecondaryValueLoading: global.isLoading,
            };
          })
        ),
        ...overviewRecentCard(
          `Active ${label}`,
          `The ${noun} with at least one blob transaction in ${OVERVIEW_RECENT_TEXT}. Each one counts one time.`,
          recentActivity?.[role].uniqueActive
        ),
        // With one day, the value is from 1 to 2 only.
        ...(timeFrame !== "1d"
          ? [
              markNetworkWide(
                {
                  name: "Avg. Active Days",
                  description: `The average number of days on which one of the active ${noun} has a blob transaction, ${
                    isDetail ? "in the time frame" : "for all time"
                  }.`,
                  metric: {
                    primary: {
                      value: activityValue(roleActivity?.avgActiveDays),
                      unit: "days",
                      numberFormatOpts: { maximumFractionDigits: 1 },
                    },
                  },
                },
                isFiltered
              ),
            ]
          : []),
      ],
      chart: (
        <ActiveAddressesChart
          {...buildChartProps(variant, global, "active-addresses")}
        />
      ),
    },
    {
      page: "address-flow",
      cards: [
        ...detailCards([
          {
            name: `New ${label}`,
            description: `The ${noun} with their first blob transaction in the time frame.`,
            metric: { primary: { value: activityValue(roleActivity?.new) } },
          },
        ]),
        ...overviewRecentCard(
          `New ${label}`,
          `The ${noun} with their first blob transaction in ${OVERVIEW_RECENT_TEXT}.`,
          recentActivity?.[role].new
        ),
      ],
      chart: <AddressFlowChart {...buildRoleChartProps("address-flow")} />,
    },
    {
      page: "total-addresses",
      cards: [
        markNetworkWide(
          {
            name: `Total ${label}`,
            description: `All the ${noun} with at least one blob transaction. The time frame does not change this value.`,
            metric: {
              primary: {
                // The detail page has no all-time metrics. The total of the
                // last period of the chart is the same value.
                value: isDetail
                  ? cardValue(
                      getLatestValue(globalDataset, roleMetrics.total),
                      !global.isLoading
                    )
                  : (metrics?.[roleMetrics.total as "totalAddresses"] as
                      | number
                      | undefined),
              },
            },
          },
          isFiltered
        ),
      ],
      chart: (
        <TotalAddressesChart {...buildRoleChartProps("total-addresses")} />
      ),
    },
    {
      page: "total-unique-addresses",
      cards: detailCards([
        {
          name: "New Senders",
          description:
            "The addresses that sent their first blob transaction in the time frame.",
          metric: {
            primary: { value: activityValue(activity?.senders.new) },
          },
        },
        {
          name: "New Receivers",
          description:
            "The addresses that received their first blob transaction in the time frame. A self-send does not make an address a receiver.",
          metric: {
            primary: { value: activityValue(activity?.receivers.new) },
          },
        },
      ]),
      chart: (
        <TotalUniqueAddressesChart
          {...buildChartProps(variant, global, "total-unique-addresses")}
        />
      ),
    },
    {
      page: "active-senders",
      cards: detailCards([
        {
          name: "Active Senders",
          description:
            "The addresses that sent at least one blob transaction in the time frame. Each one counts one time.",
          metric: {
            primary: { value: activityValue(activity?.senders.uniqueActive) },
          },
        },
      ]),
      chart: (
        <ActiveSendersChart
          {...buildChartProps(variant, categorized, "active-senders")}
        />
      ),
    },
    {
      page: "active-rollups",
      cards: [
        markNetworkWide(
          {
            name: "Active Rollups",
            description: `The rollups with at least one active sender ${
              isDetail ? "in the time frame" : "for all time"
            }.`,
            metric: {
              primary: { value: activityValue(activity?.activeRollups) },
            },
          },
          isFiltered
        ),
      ],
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
  const { variant } = props;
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
      { timeFrame: OVERVIEW_RECENT_TIME_FRAME },
      {
        enabled: variant === "overview",
        refetchOnWindowFocus: false,
        select: ({ data }) => data,
      }
    );

  const views = getAddressesViews({
    section: props,
    role,
    onRoleChange: setRole,
    timeFrame,
    activity,
    isActivityError,
    recentActivity,
    isRecentActivityError,
  });
  const isActivityLoading = activity === undefined && !isActivityError;
  const isRecentActivityLoading =
    variant === "overview" &&
    recentActivity === undefined &&
    !isRecentActivityError;

  return (
    <StatsViewsLayout
      section={props}
      views={variant === "overview" ? orderOverviewCards(views, role) : views}
      isLoading={
        !props.metrics ||
        props.global.isLoading ||
        isActivityLoading ||
        isRecentActivityLoading
      }
    />
  );
};

import type { FC } from "react";

import type { AppRouterOutputs } from "@blobscan/api";
import type { TimeFrame } from "@blobscan/zod";

import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import type { MetricDistributionPart } from "~/components/Cards/MetricDistribution";
import { MetricProgressBarSkeleton } from "~/components/Cards/MetricProgressBar";
import { MetricRangeBar } from "~/components/Cards/MetricRangeBar";
import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import {
  DEFAULT_NETWORK_ADDRESS_ROLE,
  NETWORK_ADDRESS_ROLE_CONFIG,
  NETWORK_ADDRESS_ROLES,
} from "~/components/TimeseriesCharts/address-roles";
import type { NetworkAddressRole } from "~/components/TimeseriesCharts/address-roles";
import {
  CHURNED_SERIES_COLOR,
  GLOBAL_MAIN_SERIES_COLOR,
  GLOBAL_SECONDARY_SERIES_COLOR,
  LINE_ACCENT_COLOR,
  NEW_SERIES_COLOR,
  RETURNING_SERIES_COLOR,
} from "~/components/TimeseriesCharts/colors";
import {
  addComputedColumns,
  toSingleDataset,
} from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import type { StatPageName } from "~/routes";
import { capitalize, formatNumber } from "~/utils";
import type { StatsQuery, StatsSectionProps } from "../types";
import { buildPeriodAverageCard } from "./cards";
import { getLatestPeriodValue, getPeriodAverage } from "./periods";

type AddressActivity = AppRouterOutputs["stats"]["getAddressActivity"]["data"];

/** The result of a query of the address activity of a time frame. */
export type AddressActivityQuery = {
  data?: AddressActivity;
  /** True when the address activity is not available. */
  isError: boolean;
};

/** A query with no data and no error loads. */
export function isQueryLoading({
  data,
  isError,
}: {
  data?: unknown;
  isError: boolean;
}) {
  return data === undefined && !isError;
}

/**
 * The time frame of the unique active, the new and the active days cards of
 * the overview. For all time, the first two values are the total addresses,
 * and the activity has no lowest and highest active days.
 */
export const OVERVIEW_RECENT = {
  timeFrame: "30d",
  /** The mark of the time frame in the name of a card. */
  label: "30D",
  /** The time frame in a sentence. */
  text: "the last 30 days",
} as const satisfies { timeFrame: TimeFrame; label: string; text: string };

/** The time frame of a card, in its name and in its description. */
type CardTimeScope = {
  /** A mark of the time frame after the name of the card. */
  nameMark: string;
  /** The time frame in a sentence. */
  timeText: string;
};

/** The time frame of the URL of a detail page. */
const TIME_FRAME_SCOPE: CardTimeScope = {
  nameMark: "",
  timeText: "in the time frame",
};

const RECENT_SCOPE: CardTimeScope = {
  nameMark: ` (${OVERVIEW_RECENT.label})`,
  timeText: `in ${OVERVIEW_RECENT.text}`,
};

/** The values of a period that have a card with their average. */
type PeriodKind = "active" | "new" | "returning" | "churned";

/**
 * The metrics of the cards that come from other metrics: the returning
 * addresses and the net growth.
 */
const PERIOD_COMPUTED_METRICS = NETWORK_ADDRESS_ROLES.flatMap((role) => {
  const { metrics } = NETWORK_ADDRESS_ROLE_CONFIG[role];

  return [metrics.returning, metrics.netGrowth];
});

/** The text after "The bar shows..." that tells what a value is. */
const PERIOD_KIND_NOTES: Record<PeriodKind, (noun: string) => string> = {
  active: () => "",
  new: () => "",
  returning: (noun) =>
    ` A returning address is one of the active ${noun} of a period that is not new.`,
  churned: (noun) =>
    ` The churned ${noun} of a period are those that were active in the period before and are not active in that period.`,
};

/** The text of the parts of the bar of a unique active card. */
const UNIQUE_ACTIVE_BAR_TEXTS: Record<NetworkAddressRole, string> = {
  addresses:
    "The bar shows the addresses that only send, that send and receive, and that only receive.",
  senders:
    "The bar shows the senders that only send, and the senders that also receive.",
  receivers:
    "The bar shows the receivers that also send, and the receivers that only receive.",
};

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
 * The parts of the unique active addresses of a role. An address that sends
 * and receives is an active sender and an active receiver, so the senders
 * and the receivers do not add up to the addresses. These parts do not
 * overlap. The colors of the senders and the receivers are the same as in
 * the Active Addresses chart.
 */
function getUniqueActiveParts(
  activity: AddressActivity,
  role: NetworkAddressRole
): MetricDistributionPart[] {
  const addresses = activity.addresses.uniqueActive;
  const senders = activity.senders.uniqueActive;
  const receivers = activity.receivers.uniqueActive;
  const sendersOnly: MetricDistributionPart = {
    label: "Senders only",
    value: Math.max(addresses - receivers, 0),
    color: LINE_ACCENT_COLOR,
  };
  const both: MetricDistributionPart = {
    label: "Senders and receivers",
    value: Math.max(senders + receivers - addresses, 0),
    color: GLOBAL_MAIN_SERIES_COLOR,
  };
  const receiversOnly: MetricDistributionPart = {
    label: "Receivers only",
    value: Math.max(addresses - senders, 0),
    color: GLOBAL_SECONDARY_SERIES_COLOR,
  };

  return {
    addresses: [sendersOnly, both, receiversOnly],
    senders: [sendersOnly, both],
    receivers: [both, receiversOnly],
  }[role];
}

/** The props of a bar of the address activity of a role. */
type ActivityBarProps = {
  role: NetworkAddressRole;
  activity: AddressActivityQuery;
};

/** A bar with the parts of the unique active addresses of a role. */
const UniqueActiveDistribution: FC<ActivityBarProps> = function ({
  role,
  activity: { data, isError },
}) {
  if (!data) {
    return isError ? null : (
      <MetricDistributionSkeleton
        partCount={role === DEFAULT_NETWORK_ADDRESS_ROLE ? 3 : 2}
      />
    );
  }

  // A bar with no addresses has no parts.
  if (!data[role].uniqueActive) {
    return null;
  }

  return (
    <MetricDistribution
      ariaLabel={`Unique active ${NETWORK_ADDRESS_ROLE_CONFIG[role].noun} by role`}
      unit="addresses"
      parts={getUniqueActiveParts(data, role)}
    />
  );
};

/**
 * A bar with the new and the returning addresses of the unique active
 * addresses of a role. The colors are the same as in the Address Flow chart.
 */
const FlowDistribution: FC<ActivityBarProps> = function ({
  role,
  activity: { data, isError },
}) {
  const roleActivity = data?.[role];

  if (!roleActivity) {
    return isError ? null : <MetricDistributionSkeleton partCount={2} />;
  }

  // A bar with no addresses has no parts.
  if (!roleActivity.uniqueActive) {
    return null;
  }

  return (
    <MetricDistribution
      ariaLabel={`New and returning ${NETWORK_ADDRESS_ROLE_CONFIG[role].noun}`}
      unit="addresses"
      parts={[
        { label: "New", value: roleActivity.new, color: NEW_SERIES_COLOR },
        {
          label: "Returning",
          value: Math.max(roleActivity.uniqueActive - roleActivity.new, 0),
          color: RETURNING_SERIES_COLOR,
        },
      ]}
    />
  );
};

type NetGrowthDistributionProps = {
  noun: string;
  /** The average number of new addresses in one period. */
  avgNew?: number;
  /** The average number of churned addresses in one period. */
  avgChurned?: number;
  isLoading: boolean;
};

/**
 * A bar with the average new and the average churned addresses of one
 * period: the two parts of the net growth. The colors are the same as in the
 * Address Flow chart.
 */
const NetGrowthDistribution: FC<NetGrowthDistributionProps> = function ({
  noun,
  avgNew,
  avgChurned,
  isLoading,
}) {
  if (isLoading) {
    return <MetricDistributionSkeleton partCount={2} />;
  }

  // A bar with no addresses has no parts.
  if (
    avgNew === undefined ||
    avgChurned === undefined ||
    !(avgNew + avgChurned)
  ) {
    return null;
  }

  const toPart = (
    label: string,
    value: number,
    color: MetricDistributionPart["color"]
  ) => ({
    label,
    value: Math.round(value),
    color,
    legendValue: formatNumber(Math.round(value)),
  });

  return (
    <MetricDistribution
      ariaLabel={`New and churned ${noun} in one period`}
      unit="addresses"
      parts={[
        toPart("New", avgNew, NEW_SERIES_COLOR),
        toPart("Churned", avgChurned, CHURNED_SERIES_COLOR),
      ]}
    />
  );
};

/**
 * A bar from the lowest to the highest number of active days of one address,
 * with a dot at the average. The values are counts of days of the time
 * frame, so the ends have no dates.
 */
const ActiveDaysRangeBar: FC<ActivityBarProps> = function ({ role, activity }) {
  const { noun } = NETWORK_ADDRESS_ROLE_CONFIG[role];
  const roleActivity = activity.data?.[role];

  if (isQueryLoading(activity)) {
    return <MetricProgressBarSkeleton />;
  }

  if (
    !roleActivity ||
    roleActivity.minActiveDays == null ||
    roleActivity.maxActiveDays == null
  ) {
    return null;
  }

  return (
    <MetricRangeBar
      value={roleActivity.avgActiveDays}
      valueLabel="Average"
      range={{
        min: {
          label: "Min",
          value: roleActivity.minActiveDays,
          detail: `The lowest number of active days of one of the ${noun}`,
        },
        max: {
          label: "Max",
          value: roleActivity.maxActiveDays,
          detail: `The highest number of active days of one of the ${noun}`,
        },
      }}
      unit="days"
      ariaLabel={`Active days of the ${noun}`}
    />
  );
};

/** All the addresses of a role. The time frame does not change the value. */
function buildTotalCard(
  role: NetworkAddressRole,
  { variant, metrics, global }: StatsSectionProps
): MetricsSectionCard {
  const config = NETWORK_ADDRESS_ROLE_CONFIG[role];

  return {
    name: `Total ${config.label}`,
    description: `All the ${config.noun} with at least one blob transaction. The time frame does not change this value.`,
    metric: {
      primary: {
        // The detail page has no all-time metrics. The total of the last
        // period of the chart is the same value.
        value:
          variant === "detail"
            ? cardValue(
                getLatestPeriodValue(
                  toSingleDataset(global.datasets),
                  config.metrics.total
                ),
                !global.isLoading
              )
            : metrics?.[config.metrics.total],
      },
    },
  };
}

/**
 * The unique active addresses of a role, with a bar of the senders and the
 * receivers. With the daily query, the text under the value shows the daily
 * average of the active addresses.
 */
function buildUniqueActiveCard({
  role,
  activity,
  scope,
  daily,
}: ActivityBarProps & {
  scope: CardTimeScope;
  /** The active addresses of each day of the time frame of the card. */
  daily?: StatsQuery;
}): MetricsSectionCard {
  const { label, noun, metrics } = NETWORK_ADDRESS_ROLE_CONFIG[role];
  const dailyAverage =
    daily && getPeriodAverage(toSingleDataset(daily.datasets), metrics.active);

  return {
    name: `Unique Active ${label}${scope.nameMark}`,
    description: `The ${noun} with at least one blob transaction ${
      scope.timeText
    }. Each one counts one time. ${UNIQUE_ACTIVE_BAR_TEXTS[role]}${
      daily
        ? ` The text under the value shows the average number of active ${noun} in one day.`
        : ""
    }`,
    metric: {
      primary: {
        value: cardValue(activity.data?.[role].uniqueActive, activity.isError),
      },
    },
    ...(daily
      ? {
          secondaryValue:
            dailyAverage !== undefined
              ? `${formatNumber(Math.round(dailyAverage))} daily average`
              : undefined,
          isSecondaryValueLoading: daily.isLoading,
        }
      : {}),
    footer: <UniqueActiveDistribution role={role} activity={activity} />,
    hasBar: true,
  };
}

/**
 * The unique active addresses of a role, with a bar of the new and the
 * returning ones.
 */
function buildFlowCard({
  role,
  activity,
}: ActivityBarProps): MetricsSectionCard {
  const { label, noun } = NETWORK_ADDRESS_ROLE_CONFIG[role];

  return {
    name: `Unique Active ${label}`,
    description: `The ${noun} with at least one blob transaction in the time frame. Each one counts one time. The bar shows the new ${noun}, with their first blob transaction in the time frame, and the returning ${noun}, with their first blob transaction before it.${getNewAddressesNote(
      role
    )}`,
    metric: {
      primary: {
        value: cardValue(activity.data?.[role].uniqueActive, activity.isError),
      },
    },
    footer: <FlowDistribution role={role} activity={activity} />,
    hasBar: true,
  };
}

/** The addresses of a role with their first blob transaction in the scope. */
function buildNewCard({
  role,
  activity,
  scope,
}: ActivityBarProps & { scope: CardTimeScope }): MetricsSectionCard {
  const { label, noun } = NETWORK_ADDRESS_ROLE_CONFIG[role];

  return {
    name: `New ${label}${scope.nameMark}`,
    description: `The ${noun} with their first blob transaction ${
      scope.timeText
    }.${getNewAddressesNote(role)}`,
    metric: {
      primary: {
        value: cardValue(activity.data?.[role].new, activity.isError),
      },
    },
  };
}

/**
 * The average active days of the addresses of a role, with a bar from the
 * lowest to the highest number. With one day, the value is from 1 to 2 only,
 * so that time frame has no card.
 */
function buildAvgActiveDaysCards({
  role,
  activity,
  scope,
  timeFrame,
}: ActivityBarProps & {
  scope: CardTimeScope;
  timeFrame: TimeFrame;
}): MetricsSectionCard[] {
  if (timeFrame === "1d") {
    return [];
  }

  const { noun } = NETWORK_ADDRESS_ROLE_CONFIG[role];

  return [
    {
      name: `Avg. Active Days${scope.nameMark}`,
      description: `The average number of days on which one of the active ${noun} has a blob transaction, ${scope.timeText}. The bar shows the lowest and the highest number of active days of one of the ${noun}.`,
      metric: {
        primary: {
          value: cardValue(
            activity.data?.[role].avgActiveDays,
            activity.isError
          ),
          unit: "days",
          numberFormatOpts: { maximumFractionDigits: 1 },
        },
      },
      footer: <ActiveDaysRangeBar role={role} activity={activity} />,
      hasBar: true,
    },
  ];
}

function buildActiveRollupsCard(
  activity: AddressActivityQuery,
  timeText: string
): MetricsSectionCard {
  return {
    name: "Active Rollups",
    description: `The rollups with at least one active sender ${timeText}.`,
    metric: {
      primary: {
        value: cardValue(activity.data?.activeRollups, activity.isError),
      },
    },
  };
}

/** The periods of the chart of a detail page. */
type ChartPeriods = {
  /** The dataset of the chart, with the computed metrics of the cards. */
  dataset?: TimeseriesDataset;
  isLoading: boolean;
};

/**
 * The periods of the chart of a detail page. The time frame and the
 * granularity filters set them.
 */
function getChartPeriods({ datasets, isLoading }: StatsQuery): ChartPeriods {
  const dataset = toSingleDataset(datasets);

  return {
    dataset: dataset && addComputedColumns(dataset, PERIOD_COMPUTED_METRICS),
    isLoading,
  };
}

/** An hour has no churned value, and thus no net growth. */
function hasChurnedValues({ dataset }: ChartPeriods) {
  return dataset?.granularity !== "hour";
}

/**
 * The average of a value in the periods of the chart, with a bar from the
 * lowest to the highest period.
 */
function buildPeriodAverageCards(
  role: NetworkAddressRole,
  kind: PeriodKind,
  periods: ChartPeriods
): MetricsSectionCard[] {
  if (kind === "churned" && !hasChurnedValues(periods)) {
    return [];
  }

  const { label, noun, metrics } = NETWORK_ADDRESS_ROLE_CONFIG[role];

  return [
    buildPeriodAverageCard({
      name: `Avg. ${capitalize(kind)} ${label}`,
      description: `The average number of ${kind} ${noun} in one period of the chart. The bar shows the periods with the lowest and the highest number of ${kind} ${noun}. The current period is not used.${PERIOD_KIND_NOTES[
        kind
      ](noun)}`,
      dataset: periods.dataset,
      metric: metrics[kind],
      isLoading: periods.isLoading,
      unit: noun,
      ariaLabel: `${kind} ${noun} in one period`,
    }),
  ];
}

/**
 * The net growth of a role: the new addresses minus the churned ones. The
 * second card shows the two parts of the net growth.
 */
function buildNetGrowthCards(
  role: NetworkAddressRole,
  periods: ChartPeriods
): MetricsSectionCard[] {
  if (!hasChurnedValues(periods)) {
    return [];
  }

  const { label, noun, metrics } = NETWORK_ADDRESS_ROLE_CONFIG[role];
  const average = getPeriodAverage(periods.dataset, metrics.netGrowth);
  const avgChurned = getPeriodAverage(periods.dataset, metrics.churned);
  const text = `The average net growth of the ${noun} in one period of the chart: the new ${noun} minus the churned ones. A negative value shows that more ${noun} churned than started. The current period is not used.`;
  const netGrowthCard = buildPeriodAverageCard({
    name: "Avg. Net Growth",
    description: `${text} The bar shows the periods with the lowest and the highest net growth.`,
    dataset: periods.dataset,
    metric: metrics.netGrowth,
    isLoading: periods.isLoading,
    unit: noun,
    ariaLabel: `Net growth of the ${noun} in one period`,
  });

  return [
    netGrowthCard,
    {
      name: `New vs. Churned ${label}`,
      description: `${text} The bar shows the average number of new ${noun} and of churned ${noun} in one period.`,
      metric: netGrowthCard.metric,
      footer: (
        <NetGrowthDistribution
          noun={noun}
          // The periods with a net growth are the periods with a churned
          // value, so the two averages are of the same periods.
          avgNew={
            average !== undefined && avgChurned !== undefined
              ? average + avgChurned
              : undefined
          }
          avgChurned={avgChurned}
          isLoading={periods.isLoading}
        />
      ),
      hasBar: true,
    },
  ];
}

type AddressCardsOptions = {
  section: StatsSectionProps;
  role: NetworkAddressRole;
  /** The address activity of the time frame of the cards. */
  activity: AddressActivityQuery;
};

export type OverviewAddressCardsOptions = AddressCardsOptions & {
  /** The address activity of the recent time frame. */
  recentActivity: AddressActivityQuery;
  /** The active addresses of each day of the recent time frame. */
  daily: StatsQuery;
};

/**
 * The cards of the overview, for the selected role. The total and the active
 * rollups are of all time. The other cards are of the recent time frame. The
 * layout shows the cards with a bar before the other cards.
 */
export function getOverviewAddressCards({
  section,
  role,
  activity,
  recentActivity,
  daily,
}: OverviewAddressCardsOptions): MetricsSectionCard[] {
  const recent = { role, activity: recentActivity, scope: RECENT_SCOPE };

  return [
    buildTotalCard(role, section),
    buildUniqueActiveCard({ ...recent, daily }),
    buildNewCard(recent),
    buildAvgActiveDaysCards({
      ...recent,
      timeFrame: OVERVIEW_RECENT.timeFrame,
    }),
    buildActiveRollupsCard(activity, "for all time"),
  ].flat();
}

export type DetailAddressCardsOptions = AddressCardsOptions & {
  /** The time frame of the URL. */
  timeFrame: TimeFrame;
};

type DetailCardsContext = DetailAddressCardsOptions & {
  periods: ChartPeriods;
};

/** The cards of each detail page, of the time frame of the URL. */
const DETAIL_CARDS: Partial<
  Record<StatPageName, (context: DetailCardsContext) => MetricsSectionCard[]>
> = {
  // The chart of this page has no role selector, so its cards are of the
  // addresses, also when the URL has a role. The bar of the first card has
  // the parts of each role.
  "active-addresses": ({ activity, timeFrame, periods }) => [
    buildUniqueActiveCard({
      role: DEFAULT_NETWORK_ADDRESS_ROLE,
      activity,
      scope: TIME_FRAME_SCOPE,
    }),
    // One card for each line of the chart.
    ...NETWORK_ADDRESS_ROLES.flatMap((activeRole) =>
      buildPeriodAverageCards(activeRole, "active", periods)
    ),
    ...buildAvgActiveDaysCards({
      role: DEFAULT_NETWORK_ADDRESS_ROLE,
      activity,
      scope: TIME_FRAME_SCOPE,
      timeFrame,
    }),
  ],
  // The bar of the first card has the new and the returning addresses. Then
  // one card for each series of bars of the chart.
  "address-flow": ({ role, activity, periods }) => [
    buildFlowCard({ role, activity }),
    ...(["new", "returning", "churned"] as const).flatMap((kind) =>
      buildPeriodAverageCards(role, kind, periods)
    ),
    ...buildNetGrowthCards(role, periods),
  ],
  // The total of each role. The role selector sets only the chart.
  "total-addresses": ({ section }) =>
    NETWORK_ADDRESS_ROLES.map((totalRole) =>
      buildTotalCard(totalRole, section)
    ),
  "total-unique-addresses": ({ activity }) =>
    (["senders", "receivers"] as const).map((newRole) =>
      buildNewCard({ role: newRole, activity, scope: TIME_FRAME_SCOPE })
    ),
  "active-senders": ({ activity, periods }) => [
    buildUniqueActiveCard({
      role: "senders",
      activity,
      scope: TIME_FRAME_SCOPE,
    }),
    ...buildPeriodAverageCards("senders", "active", periods),
  ],
  "active-rollups": ({ activity }) => [
    buildActiveRollupsCard(activity, TIME_FRAME_SCOPE.timeText),
  ],
};

/** The cards of a detail page of the tab. */
export function getDetailAddressCards(
  options: DetailAddressCardsOptions,
  page: StatPageName
): MetricsSectionCard[] {
  return (
    DETAIL_CARDS[page]?.({
      ...options,
      periods: getChartPeriods(options.section.global),
    }) ?? []
  );
}

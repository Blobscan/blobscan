import type { FC, ReactNode } from "react";
import { useMemo, useState } from "react";

import type { AppRouterOutputs } from "@blobscan/api";
import type { TimeFrame } from "@blobscan/zod";
import { z } from "@blobscan/zod";

import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import type { MetricDistributionPart } from "~/components/Cards/MetricDistribution";
import { MetricProgressBarSkeleton } from "~/components/Cards/MetricProgressBar";
import { MetricRangeBar } from "~/components/Cards/MetricRangeBar";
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
import { api } from "~/api-client";
import { useTimeseriesQuery } from "~/hooks/useTimeseriesQuery";
import { useUrlState } from "~/hooks/useUrlState";
import type { StatPageName } from "~/routes";
import { timeFrameParamSchema } from "~/schemas/filters";
import { formatNumber } from "~/utils";
import { markNetworkWide } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { combineRollups } from "./helpers/datasets";
import {
  formatPeriod,
  getLatestPeriodValue,
  getPeriodName,
  getPeriodAverage,
  getPeriodValueExtremes,
} from "./helpers/periods";
import type { PeriodValueExtremes } from "./helpers/periods";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsQuery, StatsSectionProps, StatsVariant } from "./types";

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

/** The values of a period that have a card with their average. */
type PeriodKind = "active" | "new" | "returning" | "churned";

/**
 * The metrics of the daily average of the overview: the active addresses of
 * each role in each day.
 */
const DAILY_ACTIVE_METRICS = [
  NETWORK_ADDRESS_ROLE_CONFIG.addresses.metrics.active,
  NETWORK_ADDRESS_ROLE_CONFIG.senders.metrics.active,
  NETWORK_ADDRESS_ROLE_CONFIG.receivers.metrics.active,
] as const;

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

type UniqueActiveDistributionProps = {
  role: NetworkAddressRole;
  activity?: AddressActivity;
  /** True when the address activity is not available. */
  isError: boolean;
};

/** A bar with the parts of the unique active addresses of a role. */
const UniqueActiveDistribution: FC<UniqueActiveDistributionProps> = function ({
  role,
  activity,
  isError,
}) {
  if (!activity) {
    return isError ? null : (
      <MetricDistributionSkeleton
        partCount={role === DEFAULT_NETWORK_ADDRESS_ROLE ? 3 : 2}
      />
    );
  }

  // A bar with no addresses has no parts.
  if (!activity[role].uniqueActive) {
    return null;
  }

  return (
    <MetricDistribution
      ariaLabel={`Unique active ${NETWORK_ADDRESS_ROLE_CONFIG[role].noun} by role`}
      unit="addresses"
      parts={getUniqueActiveParts(activity, role)}
    />
  );
};

type FlowDistributionProps = {
  noun: string;
  /** The address activity of the role. */
  activity?: AddressActivity[NetworkAddressRole];
  /** True when the address activity is not available. */
  isError: boolean;
};

/**
 * A bar with the new and the returning addresses of the unique active
 * addresses of a role. The colors are the same as in the Address Flow chart.
 */
const FlowDistribution: FC<FlowDistributionProps> = function ({
  noun,
  activity,
  isError,
}) {
  if (!activity) {
    return isError ? null : <MetricDistributionSkeleton partCount={2} />;
  }

  // A bar with no addresses has no parts.
  if (!activity.uniqueActive) {
    return null;
  }

  return (
    <MetricDistribution
      ariaLabel={`New and returning ${noun}`}
      unit="addresses"
      parts={[
        { label: "New", value: activity.new, color: NEW_SERIES_COLOR },
        {
          label: "Returning",
          value: Math.max(activity.uniqueActive - activity.new, 0),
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

type PeriodRangeBarProps = {
  /** The name of the value in a sentence, for example "new". */
  kind: string;
  /** The name of the role in a sentence, for example "senders". */
  noun: string;
  /** The average of the closed periods. */
  average?: number;
  /** The periods with the lowest and the highest values. */
  extremes?: PeriodValueExtremes;
  isLoading: boolean;
};

/**
 * A bar from the period with the lowest value to the period with the highest
 * value, with a dot at the average of the periods. The periods are those of
 * the chart: the granularity filter sets their length. A period has one
 * value, so the bar has no markers for averages of one period.
 */
const PeriodRangeBar: FC<PeriodRangeBarProps> = function ({
  kind,
  noun,
  average,
  extremes,
  isLoading,
}) {
  if (isLoading) {
    return <MetricProgressBarSkeleton />;
  }

  if (average === undefined || !extremes) {
    return null;
  }

  const { granularity = "day" } = extremes;
  const periodName = getPeriodName(granularity);

  return (
    <MetricRangeBar
      value={average}
      valueLabel={`${periodName[0]?.toUpperCase()}${periodName.slice(
        1
      )} average`}
      range={{
        min: {
          label: `Lowest ${granularity}`,
          value: extremes.min.value,
          detail: formatPeriod(extremes.min.at, granularity),
        },
        max: {
          label: `Highest ${granularity}`,
          value: extremes.max.value,
          detail: formatPeriod(extremes.max.at, granularity),
        },
      }}
      unit={noun}
      ariaLabel={`${kind} ${noun} in one ${granularity}`}
    />
  );
};

type ActiveDaysRangeBarProps = {
  /** The name of the role in a sentence, for example "senders". */
  noun: string;
  /** The address activity of the role. */
  activity?: AddressActivity[NetworkAddressRole];
  isLoading: boolean;
};

/**
 * A bar from the lowest to the highest number of active days of one address,
 * with a dot at the average. The values are counts of days of the time
 * frame, so the ends have no dates.
 */
const ActiveDaysRangeBar: FC<ActiveDaysRangeBarProps> = function ({
  noun,
  activity,
  isLoading,
}) {
  if (isLoading) {
    return <MetricProgressBarSkeleton />;
  }

  if (
    !activity ||
    activity.minActiveDays == null ||
    activity.maxActiveDays == null
  ) {
    return null;
  }

  return (
    <MetricRangeBar
      value={activity.avgActiveDays}
      valueLabel="Average"
      range={{
        min: {
          label: "Min",
          value: activity.minActiveDays,
          detail: `The lowest number of active days of one of the ${noun}`,
        },
        max: {
          label: "Max",
          value: activity.maxActiveDays,
          detail: `The highest number of active days of one of the ${noun}`,
        },
      }}
      unit="days"
      ariaLabel={`Active days of the ${noun}`}
    />
  );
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
  /** The active addresses of each day of the recent time frame. */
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
  // The periods of the chart of a detail page. The time frame and the
  // granularity filters set them.
  const chartDataset = isDetail ? toSingleDataset(global.datasets) : undefined;
  const periodDataset =
    chartDataset && addComputedColumns(chartDataset, PERIOD_COMPUTED_METRICS);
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
  // A card of the unique active addresses of a role, with a bar of its parts.
  const buildUniqueActiveCard = ({
    activeRole,
    source,
    isSourceError,
    nameMark = "",
    timeText,
    hasDailyAverage,
  }: {
    activeRole: NetworkAddressRole;
    source?: AddressActivity;
    isSourceError: boolean;
    /** A mark of the time frame after the name. */
    nameMark?: string;
    timeText: string;
    /** False when a different card of the page shows the daily average. */
    hasDailyAverage: boolean;
  }): MetricsSectionCard => {
    const config = NETWORK_ADDRESS_ROLE_CONFIG[activeRole];
    return {
      name: `Unique Active ${config.label}${nameMark}`,
      description: `The ${
        config.noun
      } with at least one blob transaction ${timeText}. Each one counts one time. ${
        UNIQUE_ACTIVE_BAR_TEXTS[activeRole]
      }${hasDailyAverage ? ` ${dailyAverageText(config.noun)}` : ""}`,
      metric: {
        primary: {
          value: cardValue(source?.[activeRole].uniqueActive, isSourceError),
        },
      },
      ...(hasDailyAverage ? dailyAverage(activeRole) : {}),
      footer: (
        <UniqueActiveDistribution
          role={activeRole}
          activity={source}
          isError={isSourceError}
        />
      ),
      hasBar: true,
    };
  };
  const uniqueActiveCard = (
    activeRole: NetworkAddressRole,
    hasDailyAverage: boolean
  ) =>
    buildUniqueActiveCard({
      activeRole,
      source: activity,
      isSourceError: isActivityError,
      timeText: "in the time frame",
      hasDailyAverage,
    });
  const recentUniqueActiveCard = buildUniqueActiveCard({
    activeRole: role,
    source: recentActivity,
    isSourceError: isRecentActivityError,
    nameMark: ` (${OVERVIEW_RECENT.label})`,
    timeText: `in ${OVERVIEW_RECENT.text}`,
    hasDailyAverage: true,
  });
  // The average of the periods of the chart, with a bar from the lowest to
  // the highest period. The overview has no cards of the time frame.
  const avgCards = (
    cardRole: NetworkAddressRole,
    kind: PeriodKind
  ): MetricsSectionCard[] => {
    // An hour has no churned value.
    const hasNoValues =
      kind === "churned" && periodDataset?.granularity === "hour";

    if (!isDetail || hasNoValues) {
      return [];
    }

    const config = NETWORK_ADDRESS_ROLE_CONFIG[cardRole];
    const metric = config.metrics[kind];
    const average = getPeriodAverage(periodDataset, metric);

    return [
      {
        name: `Avg. ${kind[0]?.toUpperCase()}${kind.slice(1)} ${config.label}`,
        description: `The average number of ${kind} ${
          config.noun
        } in one period of the chart. The bar shows the periods with the lowest and the highest number of ${kind} ${
          config.noun
        }. The current period is not used.${PERIOD_KIND_NOTES[kind](
          config.noun
        )}`,
        metric: {
          primary: {
            value: cardValue(
              average !== undefined ? Math.round(average) : undefined,
              !global.isLoading
            ),
          },
        },
        footer: (
          <PeriodRangeBar
            kind={kind}
            noun={config.noun}
            average={average}
            extremes={getPeriodValueExtremes(periodDataset, metric)}
            isLoading={global.isLoading}
          />
        ),
        hasBar: true,
      },
    ];
  };
  const avgActiveCards = (activeRole: NetworkAddressRole) =>
    avgCards(activeRole, "active");
  // The net growth of the role: the new addresses minus the churned ones.
  // An hour has no churned value, so hourly periods have no net growth.
  const netGrowthCards = (): MetricsSectionCard[] => {
    if (!isDetail || periodDataset?.granularity === "hour") {
      return [];
    }

    const average = getPeriodAverage(periodDataset, roleMetrics.netGrowth);
    const avgChurned = getPeriodAverage(periodDataset, roleMetrics.churned);
    const value = cardValue(
      average !== undefined ? Math.round(average) : undefined,
      !global.isLoading
    );
    const text = `The average net growth of the ${noun} in one period of the chart: the new ${noun} minus the churned ones. A negative value shows that more ${noun} churned than started. The current period is not used.`;

    return [
      {
        name: "Avg. Net Growth",
        description: `${text} The bar shows the periods with the lowest and the highest net growth.`,
        metric: { primary: { value } },
        footer: (
          <PeriodRangeBar
            kind="net growth of"
            noun={noun}
            average={average}
            extremes={getPeriodValueExtremes(
              periodDataset,
              roleMetrics.netGrowth
            )}
            isLoading={global.isLoading}
          />
        ),
        hasBar: true,
      },
      {
        name: `New vs. Churned ${label}`,
        description: `${text} The bar shows the average number of new ${noun} and of churned ${noun} in one period.`,
        metric: { primary: { value } },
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
            isLoading={global.isLoading}
          />
        ),
        hasBar: true,
      },
    ];
  };
  // The unique active addresses of the role, with a bar of the new and the
  // returning ones.
  const flowCard: MetricsSectionCard = {
    name: `Unique Active ${label}`,
    description: `The ${noun} with at least one blob transaction in the time frame. Each one counts one time. The bar shows the new ${noun}, with their first blob transaction in the time frame, and the returning ${noun}, with their first blob transaction before it.${getNewAddressesNote(
      role
    )}`,
    metric: {
      primary: { value: activityValue(activity?.[role].uniqueActive) },
    },
    footer: (
      <FlowDistribution
        noun={noun}
        activity={activity?.[role]}
        isError={isActivityError}
      />
    ),
    hasBar: true,
  };
  const recentCardValue = (value?: number) => ({
    primary: { value: cardValue(value, isRecentActivityError) },
  });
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
  // With one day, the value is from 1 to 2 only. The all-time activity has
  // no lowest and highest active days, so the card of the overview shows the
  // recent time frame, the same as the unique active and the new cards.
  const activeDaysSource = isDetail ? activity : recentActivity;
  const isActiveDaysError = isDetail ? isActivityError : isRecentActivityError;
  const avgActiveDaysCards: MetricsSectionCard[] =
    timeFrame !== "1d"
      ? [
          {
            name: `Avg. Active Days${
              isDetail ? "" : ` (${OVERVIEW_RECENT.label})`
            }`,
            description: `The average number of days on which one of the active ${noun} has a blob transaction, ${
              isDetail ? "in the time frame" : `in ${OVERVIEW_RECENT.text}`
            }. The bar shows the lowest and the highest number of active days of one of the ${noun}.`,
            metric: {
              primary: {
                value: cardValue(
                  activeDaysSource?.[role].avgActiveDays,
                  isActiveDaysError
                ),
                unit: "days",
                numberFormatOpts: { maximumFractionDigits: 1 },
              },
            },
            footer: (
              <ActiveDaysRangeBar
                noun={noun}
                activity={activeDaysSource?.[role]}
                isLoading={activeDaysSource === undefined && !isActiveDaysError}
              />
            ),
            hasBar: true,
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
      // The chart of this page has no role selector, so its cards are of
      // the addresses. The bar of the first card has the parts of each role.
      "active-addresses": [
        uniqueActiveCard(DEFAULT_NETWORK_ADDRESS_ROLE, false),
        // One card for each line of the chart.
        ...NETWORK_ADDRESS_ROLES.flatMap(avgActiveCards),
        ...avgActiveDaysCards,
      ],
      // The bar of the first card has the new and the returning addresses.
      // Then one card for each series of bars of the chart.
      "address-flow": [
        flowCard,
        ...(["new", "returning", "churned"] as const).flatMap((kind) =>
          avgCards(role, kind)
        ),
        ...netGrowthCards(),
      ],
      "total-addresses": [totalCard],
      "total-unique-addresses": [newCard("senders"), newCard("receivers")],
      "active-senders": [
        uniqueActiveCard("senders", false),
        ...avgActiveCards("senders"),
      ],
      "active-rollups": [activeRollupsCard],
    },
  };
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
  // The charts of the overview show only the last days, so the daily average
  // of the recent time frame has its own query.
  const isDailyEnabled = isOverview;
  const { data: dailyDatasets, isError: isDailyError } = useTimeseriesQuery({
    metrics: [...DAILY_ACTIVE_METRICS],
    timeFrame: OVERVIEW_RECENT.timeFrame,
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
  const views: StatsChartView[] = getAddressesCharts({
    section: props,
    activeSenders,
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
      // With more bar cards on a line, the legend of the distribution bar
      // does not fit.
      maxBarCardsPerLine={2}
      isLoading={
        !props.metrics ||
        props.global.isLoading ||
        isActivityLoading ||
        isRecentActivityLoading
      }
    />
  );
};

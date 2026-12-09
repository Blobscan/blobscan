import type { TimeseriesMetric } from "~/types";
import type { TimeseriesChartProps } from "../Charts/TimeseriesChartBase";
import type { FormulaMetric } from "./helpers";

export const NETWORK_ADDRESS_ROLES = [
  "addresses",
  "senders",
  "receivers",
] as const;

/**
 * The addresses that a network address metric counts: the senders, the
 * receivers, or the addresses in either role (see the Addresses section of
 * GLOSSARY.md).
 */
export type NetworkAddressRole = (typeof NETWORK_ADDRESS_ROLES)[number];

export const DEFAULT_NETWORK_ADDRESS_ROLE: NetworkAddressRole = "addresses";

/** The props of a chart that shows the addresses of one role. */
export type NetworkAddressRoleChartProps = TimeseriesChartProps & {
  role: NetworkAddressRole;
};

/** Makes one item for each role, for example the chart of the role. */
export function forEachNetworkAddressRole<T>(
  build: (role: NetworkAddressRole) => T
): Record<NetworkAddressRole, T> {
  return Object.fromEntries(
    NETWORK_ADDRESS_ROLES.map((role) => [role, build(role)])
  ) as Record<NetworkAddressRole, T>;
}

/** The running total metrics. The all-time metrics have the same names. */
export type TotalAddressesMetric = Extract<
  TimeseriesMetric,
  "totalAddresses" | "totalSenders" | "totalReceivers"
>;

export type NetworkAddressRoleConfig = {
  /** The plural name of the role, for example "Senders". */
  label: string;
  /** The name of the role in a sentence, for example "senders". */
  noun: string;
  metrics: {
    active: TimeseriesMetric;
    new: TimeseriesMetric;
    churned: TimeseriesMetric;
    total: TotalAddressesMetric;
    /** The active addresses that are not new. */
    returning: FormulaMetric;
    /** The churned addresses, as a negative value. */
    churnedFlow: FormulaMetric;
    /** The new addresses minus the churned addresses. */
    netGrowth: FormulaMetric;
  };
};

/** The names and the metrics of each role. */
export const NETWORK_ADDRESS_ROLE_CONFIG: Record<
  NetworkAddressRole,
  NetworkAddressRoleConfig
> = {
  addresses: {
    label: "Addresses",
    noun: "addresses",
    metrics: {
      active: "totalActiveAddresses",
      new: "totalNewAddresses",
      churned: "totalChurnedAddresses",
      total: "totalAddresses",
      returning: "returningAddresses",
      churnedFlow: "churnedAddressesFlow",
      netGrowth: "netAddressGrowth",
    },
  },
  senders: {
    label: "Senders",
    noun: "senders",
    metrics: {
      active: "totalActiveSenders",
      // The legacy name of the new senders.
      new: "totalUniqueSenders",
      churned: "totalChurnedSenders",
      total: "totalSenders",
      returning: "returningSenders",
      churnedFlow: "churnedSendersFlow",
      netGrowth: "netSenderGrowth",
    },
  },
  receivers: {
    label: "Receivers",
    noun: "receivers",
    metrics: {
      active: "totalActiveReceivers",
      // The legacy name of the new receivers.
      new: "totalUniqueReceivers",
      churned: "totalChurnedReceivers",
      total: "totalReceivers",
      returning: "returningReceivers",
      churnedFlow: "churnedReceiversFlow",
      netGrowth: "netReceiverGrowth",
    },
  },
};

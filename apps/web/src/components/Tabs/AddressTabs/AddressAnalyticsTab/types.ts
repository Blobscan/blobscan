import type { ReactNode } from "react";

import type { AppRouterOutputs } from "@blobscan/api";

export type AddressOverall = AppRouterOutputs["address"]["getOverall"]["data"];
export type AddressTimeseries =
  AppRouterOutputs["address"]["getTimeseries"]["data"];
export type RoleTotals = AddressOverall["sent"];

export type AddressRole = "sent" | "received";

/** The props that the Analytics tab gives to each of its sections. */
export type AnalyticsSectionProps = {
  address: string;
  /** The totals of the selected time frame. */
  overall?: AddressOverall;
  /** The totals of all the time. Some cards do not use the time frame. */
  allTimeOverall?: AddressOverall;
  /**
   * The timeseries of the cards: hours for `1d` and `7d`, and days for the
   * other time frames. The daily cards need it.
   */
  cardTimeseries?: AddressTimeseries;
  /** The timeseries of the charts, with the selected granularity. */
  chartTimeseries?: AddressTimeseries;
  isChartTimeseriesLoading: boolean;
  /** The roles that the page shows. */
  roles: AddressRole[];
  /** The role with more transactions. */
  mainRole?: AddressRole;
  /** True when the network has an ETH price. */
  showUsd: boolean;
  /**
   * The time frame selector and the granularity selector. A section can add
   * its own controls after them.
   */
  timeControls: ReactNode;
  /** True when the queries can run. */
  enabled: boolean;
};

import type { Axis } from "../Charts/ChartBase";

type ValueAxisType = "count" | "average";

/**
 * The y-axis of the fee charts in ether. The values are in wei, and the axis
 * shows them in ether.
 */
export function etherFeeAxis(type: ValueAxisType = "count"): Axis {
  return { type, unitType: "ether", unit: "wei", displayUnit: "ether" };
}

/** The y-axis of the fee charts in USD. */
export function usdFeeAxis(type: ValueAxisType = "count"): Axis {
  return { type, unitType: "fiat", unit: "USD" };
}

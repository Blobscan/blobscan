import type { EtherUnit } from "@blobscan/eth-format";

import type { TimeseriesGranularity } from "~/types";
import type { ByteUnit } from "~/utils";

export type AxisType = "count" | "average" | "time";

export type AxisUnitType = "ether" | "byte" | "fiat" | "percentage";

export type FiatUnit = "USD";

interface AxisBase {
  type: AxisType;
  unitType?: AxisUnitType;
  unit?: EtherUnit | ByteUnit | FiatUnit;
  displayUnit?: EtherUnit | ByteUnit | FiatUnit;
  /**
   * Fit the axis to the values and do not start it at zero. Use it for a
   * value that is never near zero, for example a price.
   */
  scale?: boolean;
}
export interface TimeAxis extends AxisBase {
  type: "time";
  /**
   * The length of each period. It sets the date format. The default is a day.
   */
  granularity?: TimeseriesGranularity;
  unitType?: never;
  unit?: never;
  displayUnit?: never;
}

export interface UnitlessAxis extends AxisBase {
  type: Exclude<AxisType, "time">;
  unitType?: never;
  unit?: never;
  displayUnit?: never;
}

export interface EtherAxis extends AxisBase {
  type: Exclude<AxisType, "time">;
  unitType: "ether";
  unit: EtherUnit;
  displayUnit?: EtherUnit;
}

export interface BytesAxis extends AxisBase {
  type: Exclude<AxisType, "time">;
  unitType: "byte";
  unit: ByteUnit;
  displayUnit?: ByteUnit;
}

export interface FiatAxis extends AxisBase {
  type: Exclude<AxisType, "time">;
  unitType: "fiat";
  unit: FiatUnit;
  displayUnit?: never;
}

/**
 * An axis of ratios. A value of 1 shows as "100%".
 */
export interface PercentageAxis extends AxisBase {
  type: Exclude<AxisType, "time">;
  unitType: "percentage";
  unit?: never;
  displayUnit?: never;
}

export type Axis =
  | TimeAxis
  | UnitlessAxis
  | EtherAxis
  | BytesAxis
  | FiatAxis
  | PercentageAxis;

export type Axes = {
  x: Axis;
  y: Axis;
  /**
   * A second y-axis on the right. A series uses it when its `yAxisIndex` is
   * 1. Use it for values with a different scale or unit.
   */
  y2?: Axis;
};

export type StandardEncoding = {
  x: number[];
  y: number[];
};

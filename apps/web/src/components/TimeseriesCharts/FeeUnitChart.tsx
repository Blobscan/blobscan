import type { ReactNode } from "react";
import { useState } from "react";

import type { EtherUnit } from "@blobscan/eth-format";

import type { TimeseriesChartProps } from "../Charts/TimeseriesChartBase";
import { ChartMetricSelect, ETHER_UNIT_OPTIONS } from "../Selects";
import type { ChartMetricOption } from "../Selects";
import type { FeeUnit } from "../Toggles";
import type { TimeseriesChartComponent } from "./factories";

/** A unit of the unit dropdown of a fee chart: USD or an Ether unit. */
export type FeeChartUnit = "usd" | EtherUnit;

type FeeUnitChartProps = Omit<
  TimeseriesChartProps,
  "headerControls" | "displayUnit"
> & {
  ethChart: TimeseriesChartComponent;
  usdChart?: TimeseriesChartComponent;
  /**
   * The first unit. "eth" is the Ether unit of the Ether chart, for example
   * Gwei.
   */
  defaultUnit: FeeUnit;
  headerControls?: (unit: FeeUnit) => ReactNode;
};

/** The options of the unit dropdown: USD, then the Ether units. */
export const FEE_CHART_UNIT_OPTIONS: readonly ChartMetricOption<FeeChartUnit>[] =
  [
    { value: "usd", label: "USD", description: "US dollars" },
    ...ETHER_UNIT_OPTIONS,
  ];

type FeeUnitSelectProps = {
  /** The default is USD, then the Ether units. */
  options?: readonly ChartMetricOption<FeeChartUnit>[];
  value: FeeChartUnit;
  onChange: (unit: FeeChartUnit) => void;
};

/** The unit dropdown of the header of a fee chart. */
export function FeeUnitSelect({
  options = FEE_CHART_UNIT_OPTIONS,
  value,
  onChange,
}: FeeUnitSelectProps) {
  return (
    <ChartMetricSelect
      options={options}
      value={value}
      onChange={onChange}
      aria-label="Select the fee unit"
    />
  );
}

/**
 * Shows a fee chart in USD or in an Ether unit. The chart header has a unit
 * dropdown before the other header controls. Without a USD chart, it shows
 * only the Ether chart, which has its own dropdown of the Ether units.
 */
export function FeeUnitChart({
  ethChart: EthChart,
  usdChart: UsdChart,
  defaultUnit,
  headerControls,
  isLoading,
  ...chartProps
}: FeeUnitChartProps) {
  const [unit, setUnit] = useState<FeeChartUnit>(
    defaultUnit === "usd" ? "usd" : EthChart.yDisplayUnit ?? "ether"
  );

  if (!UsdChart) {
    return (
      <EthChart
        {...chartProps}
        isLoading={isLoading}
        headerControls={headerControls?.("eth")}
      />
    );
  }

  const controls = (
    <div className="flex items-center gap-3">
      <FeeUnitSelect value={unit} onChange={setUnit} />
      {headerControls?.(unit === "usd" ? "usd" : "eth")}
    </div>
  );

  // The dropdown shows the unit, so the title does not.
  const unitChartProps = {
    ...chartProps,
    isLoading,
    hideTitleUnit: true,
    headerControls: controls,
  };

  return unit === "usd" ? (
    <UsdChart {...unitChartProps} />
  ) : (
    <EthChart {...unitChartProps} displayUnit={unit} />
  );
}

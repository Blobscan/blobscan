import type { ReactNode } from "react";
import { useState } from "react";

import type { TimeseriesChartProps } from "../Charts/TimeseriesChartBase";
import { ChartMetricSelect } from "../Selects";
import type { ChartMetricOption } from "../Selects";
import type { FeeUnit } from "../Toggles";
import type { TimeseriesChartComponent } from "./factories";

type FeeUnitChartProps = Omit<TimeseriesChartProps, "headerControls"> & {
  ethChart: TimeseriesChartComponent;
  usdChart?: TimeseriesChartComponent;
  defaultUnit: FeeUnit;
  headerControls?: (unit: FeeUnit) => ReactNode;
};

/**
 * The options of the unit dropdown. etherUnit is the unit of the Ether
 * chart axis, for example "Ether" or "Gwei".
 */
export function getFeeUnitOptions(
  etherUnit?: string
): ChartMetricOption<FeeUnit>[] {
  return [
    { value: "usd", label: "USD", description: "US dollars" },
    {
      value: "eth",
      label: etherUnit ?? "ETH",
      description:
        etherUnit && etherUnit !== "ETH" && etherUnit !== "Ether"
          ? `Ether, in ${etherUnit}`
          : "Ether",
    },
  ];
}

/**
 * Shows a fee chart in ETH or in USD. The chart header has a unit dropdown
 * before the other header controls. Without a USD chart, it shows only the
 * ETH chart and no dropdown.
 */
export function FeeUnitChart({
  ethChart: EthChart,
  usdChart: UsdChart,
  defaultUnit,
  headerControls,
  isLoading,
  ...chartProps
}: FeeUnitChartProps) {
  const [unit, setUnit] = useState<FeeUnit>(defaultUnit);

  if (!UsdChart) {
    return (
      <EthChart
        {...chartProps}
        isLoading={isLoading}
        headerControls={headerControls?.("eth")}
      />
    );
  }

  const Chart = unit === "usd" ? UsdChart : EthChart;

  return (
    <Chart
      {...chartProps}
      isLoading={isLoading}
      // The dropdown shows the unit, so the title does not.
      hideTitleUnit
      headerControls={
        <div className="flex items-center gap-3">
          <ChartMetricSelect
            options={getFeeUnitOptions(EthChart.yUnit)}
            value={unit}
            onChange={setUnit}
            aria-label="Select the fee unit"
          />
          {headerControls?.(unit)}
        </div>
      }
    />
  );
}

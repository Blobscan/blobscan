import type { FC } from "react";
import { useState } from "react";
import { useTheme } from "next-themes";

import { Card } from "~/components/Cards/Card";
import { ChartBase } from "~/components/Charts/ChartBase";
import { ChartMetricSelect, ETHER_UNIT_OPTIONS } from "~/components/Selects";
import { FEE_CHART_UNIT_OPTIONS } from "~/components/TimeseriesCharts/FeeUnitChart";
import type { FeeChartUnit } from "~/components/TimeseriesCharts/FeeUnitChart";
import type { ThemeMode } from "~/types";
import type { ChartSpec, buildDataset } from "./helpers/charts";
import type { AddressRole, AddressTimeseries } from "./types";

const ROLE_TITLE_LABELS: Record<AddressRole, string> = {
  sent: "As Sender",
  received: "As Receiver",
};

export type SectionChartProps = {
  chart: ChartSpec;
  data?: AddressTimeseries;
  /** The dataset made from `data`. All the charts of a section share it. */
  dataset?: ReturnType<typeof buildDataset>;
  roles: AddressRole[];
  /** The role with more transactions. Some charts show only this role. */
  mainRole?: AddressRole;
  /** True when the network has an ETH price. A fee chart can then show USD. */
  showUsd?: boolean;
  isLoading?: boolean;
};

/**
 * Shows one chart of a section in its own card. The header of a fee chart
 * has a unit dropdown, the same as the fee charts of the stats: USD first
 * when the network has an ETH price, then the Ether units.
 */
export const SectionChart: FC<SectionChartProps> = function ({
  chart: {
    title,
    description,
    y2Axis,
    byFeeUnit,
    tooltipOpts,
    sortSeries,
    mainRoleOnly,
    ...chart
  },
  data,
  dataset,
  roles,
  mainRole = "sent",
  showUsd = false,
  isLoading,
}) {
  const { resolvedTheme } = useTheme();
  const theme = (resolvedTheme ?? "light") as ThemeMode;
  // Null selects the first unit: USD when the network has an ETH price, and
  // Gwei when it does not. The ETH price of the network loads after the
  // first render.
  const [selectedUnit, setSelectedUnit] = useState<FeeChartUnit | null>(null);
  const unitOptions = showUsd ? FEE_CHART_UNIT_OPTIONS : ETHER_UNIT_OPTIONS;
  const unit =
    selectedUnit && unitOptions.some(({ value }) => value === selectedUnit)
      ? selectedUnit
      : showUsd
      ? "usd"
      : "Gwei";
  const { yAxis, series } = byFeeUnit ? byFeeUnit(unit) : chart;
  const chartSeries = series(
    mainRoleOnly ? [mainRole] : roles,
    theme,
    data?.granularity ?? "day"
  );

  return (
    <Card>
      <ChartBase
        title={
          mainRoleOnly ? `${title} (${ROLE_TITLE_LABELS[mainRole]})` : title
        }
        description={description}
        isLoading={isLoading}
        dataset={dataset}
        series={chartSeries}
        axes={{
          x: { type: "time", granularity: data?.granularity },
          y: yAxis,
          y2: y2Axis,
        }}
        // The dropdown shows the unit, so the title does not.
        hideTitleUnit={!!byFeeUnit}
        headerControls={
          byFeeUnit && (
            <ChartMetricSelect
              options={unitOptions}
              value={unit}
              onChange={setSelectedUnit}
              aria-label="Select the fee unit"
            />
          )
        }
        tooltipOpts={tooltipOpts}
        sortSeries={sortSeries}
        legendPosition="bottom"
        // The size of the charts of the stats detail pages.
        size="2xl"
        skeletonOpts={{
          chart: { variant: "bar", itemCount: 90 },
          legend: {
            itemCount:
              Math.max(chartSeries.length, 1) +
              (chartSeries.length > 1 ? 1 : 0),
          },
        }}
      />
    </Card>
  );
};

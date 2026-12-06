import type { FC } from "react";
import { useTheme } from "next-themes";

import { Card } from "~/components/Cards/Card";
import { ChartBase } from "~/components/Charts/ChartBase";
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
  isLoading?: boolean;
};

/** Shows one chart of a section in its own card. */
export const SectionChart: FC<SectionChartProps> = function ({
  chart: {
    title,
    description,
    yAxis,
    y2Axis,
    series,
    tooltipOpts,
    sortSeries,
    mainRoleOnly,
  },
  data,
  dataset,
  roles,
  mainRole = "sent",
  isLoading,
}) {
  const { resolvedTheme } = useTheme();
  const theme = (resolvedTheme ?? "light") as ThemeMode;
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
        tooltipOpts={tooltipOpts}
        sortSeries={sortSeries}
        legendPosition="bottom"
        size="lg"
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

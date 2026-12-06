import type { ReactNode } from "react";
import { useMemo } from "react";

import { SeoMetaTags } from "~/components/SeoMetaTags";
import { useChain } from "~/hooks/useChain";
import { useTimeseriesQuery } from "~/hooks/useTimeseriesQuery";
import { useUrlState } from "~/hooks/useUrlState";
import { feeUnitParamsSchema } from "~/schemas/feeUnit";
import {
  categoriesParamSchema,
  granularityParamSchema,
  rollupsSchema,
  timeFrameParamSchema,
} from "~/schemas/filters";
import type { TimeseriesGranularity } from "~/types";
import {
  getTimeFrameDays,
  getTimeFrameGranularity,
  isTimeFrameGranularity,
} from "~/utils";
import type { SkeletonChartOptions } from "./Charts/ChartBase/helpers/skeleton";
import { TimeseriesControlBar } from "./ControlBars/TimeseriesControlBar";
import { Header } from "./Header";
import { DEFAULT_CHART_TIME_FRAME } from "./Selectors";
import type { ChartTimeFrame } from "./Selectors";
import type { TimeseriesChartComponent } from "./TimeseriesCharts/factories";
import { getForkMarkers } from "./TimeseriesCharts/fork-markers";

export type TimeseriesChartPageProps = {
  chart: TimeseriesChartComponent;
  /**
   * The same chart in USD. With it, the control bar shows a USD/Ether selector.
   */
  usdChart?: TimeseriesChartComponent;
  /**
   * Returns the description of the chart for the length of its periods, for
   * example "This chart shows the total blobs per day".
   */
  description: (granularity: TimeseriesGranularity) => string;
  enableControls?: boolean;
  title: ReactNode;
  isCategorizedTimeseries?: boolean;
  /**
   * Mark the fork activations of the network with vertical lines. Use it
   * when a fork changes the values of the chart (e.g. the blob gas limit).
   */
  showForkMarkers?: boolean;
};

const SKELETON_ITEM_COUNTS = [
  7, 15, 30, 90, 180, 365, 720,
] as const satisfies readonly SkeletonChartOptions["itemCount"][];

// "All" has no fixed number of days. The mainnet blobs start in March 2024.
const ALL_TIME_FRAME_DAYS = 960;

const PERIODS_PER_DAY = {
  hour: 24,
  day: 1,
  week: 1 / 7,
  month: 1 / 30,
  year: 1 / 365,
} satisfies Record<TimeseriesGranularity, number>;

/**
 * Returns the skeleton size nearest to the number of periods of the time
 * frame.
 */
function getSkeletonItemCount(
  timeFrame: ChartTimeFrame,
  granularity: TimeseriesGranularity
) {
  const days =
    timeFrame === "All" ? ALL_TIME_FRAME_DAYS : getTimeFrameDays(timeFrame);
  const periods = days * PERIODS_PER_DAY[granularity];

  return SKELETON_ITEM_COUNTS.reduce((nearest, count) =>
    Math.abs(count - periods) < Math.abs(nearest - periods) ? count : nearest
  );
}

const controlQueryParamsSchema = categoriesParamSchema
  .merge(rollupsSchema)
  .merge(timeFrameParamSchema)
  .merge(granularityParamSchema)
  .merge(feeUnitParamsSchema);

export const TimeseriesChartPage = function ({
  chart: ethChart,
  usdChart,
  title,
  description,
  isCategorizedTimeseries,
  showForkMarkers,
}: TimeseriesChartPageProps) {
  const chain = useChain();
  const markers = useMemo(
    () => (showForkMarkers && chain ? getForkMarkers(chain.forks) : undefined),
    [showForkMarkers, chain]
  );
  const { state, isReady } = useUrlState(controlQueryParamsSchema);
  const queryParamsExists = Boolean(
    state?.categories?.length || state?.rollups?.length
  );
  const categories = queryParamsExists ? state?.categories : ["other" as const];
  const rollups = queryParamsExists ? state?.rollups : ["all" as const];
  const allRollupsSelected = rollups && rollups[0] === "all";
  const itemCount = !allRollupsSelected
    ? (categories?.length ?? 0) + (rollups?.length ?? 0)
    : undefined;
  const unit = usdChart ? state?.unit ?? "eth" : "eth";
  const Chart = unit === "usd" && usdChart ? usdChart : ethChart;
  const timeFrame = state?.timeFrame ?? DEFAULT_CHART_TIME_FRAME;
  const isCategorized = Boolean(isCategorizedTimeseries);
  const defaultGranularity = getTimeFrameGranularity(timeFrame, {
    isCategorized,
  });
  // Use the default granularity when the time frame does not allow the
  // granularity of the URL.
  const selectedGranularity =
    state?.granularity &&
    isTimeFrameGranularity(state.granularity, timeFrame, { isCategorized })
      ? state.granularity
      : undefined;
  const granularity = selectedGranularity ?? defaultGranularity;

  const { data: chartDatasets, isLoading } = useTimeseriesQuery({
    metrics: Chart.requiredMetrics,
    timeFrame,
    // The default granularity is not sent, so that the requests with and
    // without it share the cache.
    granularity:
      selectedGranularity !== defaultGranularity
        ? selectedGranularity
        : undefined,
    categories: isCategorizedTimeseries ? categories : undefined,
    rollups: isCategorizedTimeseries ? rollups : undefined,
  });

  if (!isReady) {
    return null;
  }

  const descriptionText = description(granularity);

  return (
    <>
      <SeoMetaTags
        title={typeof title === "string" ? title : undefined}
        description={descriptionText}
      />
      <div className="flex flex-col gap-8">
        <Header>{title}</Header>
        <div>{descriptionText}</div>
        <TimeseriesControlBar
          isCategorizedTimeseries={isCategorizedTimeseries}
          showFeeUnitToggle={Boolean(usdChart)}
          etherUnit={ethChart.yUnit}
        />
        <Chart
          dataset={chartDatasets}
          isLoading={isLoading}
          markers={markers}
          size="2xl"
          skeletonOpts={{
            chart: {
              itemCount: getSkeletonItemCount(timeFrame, granularity),
            },
            legend: itemCount
              ? {
                  itemCount,
                }
              : undefined,
          }}
        />
      </div>
    </>
  );
};

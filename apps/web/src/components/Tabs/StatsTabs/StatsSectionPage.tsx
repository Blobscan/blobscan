import type { FC } from "react";
import { useMemo } from "react";

import { TimeseriesControlBar } from "~/components/ControlBars/TimeseriesControlBar";
import { Header } from "~/components/Header";
import { DEFAULT_CHART_TIME_FRAME } from "~/components/Selectors";
import { SeoMetaTags } from "~/components/SeoMetaTags";
import { getForkMarkers } from "~/components/TimeseriesCharts/fork-markers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import { useBlobParams } from "~/hooks/useBlobParams";
import { useChain } from "~/hooks/useChain";
import { useIsMainnet } from "~/hooks/useIsMainnet";
import { useStatsFilters } from "~/hooks/useStatsFilters";
import type { StatsSection } from "~/hooks/useStatsSection";
import { useTimeseriesQuery } from "~/hooks/useTimeseriesQuery";
import { useUrlState } from "~/hooks/useUrlState";
import ErrorPage from "~/pages/_error";
import {
  granularityParamSchema,
  timeFrameParamSchema,
} from "~/schemas/filters";
import { getTimeFrameGranularity, isTimeFrameGranularity } from "~/utils";
import { aggregateTimeFrame } from "./helpers/metrics";
import { getCategorizedMetrics, getGlobalMetrics } from "./helpers/queries";
import { STATS_SECTIONS } from "./index";

const timeParamsSchema = timeFrameParamSchema.merge(granularityParamSchema);

function toArray(datasets?: TimeseriesDataset | TimeseriesDataset[]) {
  if (!datasets) {
    return undefined;
  }

  return Array.isArray(datasets) ? datasets : [datasets];
}

function toSingle(datasets?: TimeseriesDataset | TimeseriesDataset[]) {
  return Array.isArray(datasets) ? datasets[0] : datasets;
}

export type StatsSectionPageProps = {
  section: StatsSection;
};

/**
 * The detail page of a stats section: a control bar with the time frame, the
 * granularity and the filters, the cards of the selection and full charts.
 */
export const StatsSectionPage: FC<StatsSectionPageProps> = function ({
  section,
}) {
  const config = STATS_SECTIONS[section];
  const { Component, label, description, isNetworkWide } = config;
  const isCategorized = !isNetworkWide;

  const chain = useChain();
  const hasEthPrice = useIsMainnet();
  const { blobSize, gasPerBlob } = useBlobParams();
  const { filters, isFiltered } = useStatsFilters();
  const { state, isReady } = useUrlState(timeParamsSchema);
  const markers = useMemo(
    () => (chain ? getForkMarkers(chain.forks) : undefined),
    [chain]
  );

  const timeFrame = state?.timeFrame ?? DEFAULT_CHART_TIME_FRAME;
  // The two queries use the same granularity, so that their periods match.
  const granularity =
    state?.granularity &&
    isTimeFrameGranularity(state.granularity, timeFrame, { isCategorized })
      ? state.granularity
      : getTimeFrameGranularity(timeFrame, { isCategorized });

  const {
    data: categorizedDatasets,
    isLoading: isCategorizedLoading,
    error: categorizedError,
  } = useTimeseriesQuery({
    metrics: getCategorizedMetrics("detail", hasEthPrice),
    // Without a filter, the charts show each rollup and the "other" category.
    categories: isFiltered ? filters.categories : ["other"],
    rollups: isFiltered ? filters.rollups : ["all"],
    timeFrame,
    granularity,
    enabled: isReady && isCategorized,
  });
  const {
    data: globalDatasets,
    isLoading: isGlobalLoading,
    error: globalError,
  } = useTimeseriesQuery({
    metrics: getGlobalMetrics("detail", hasEthPrice),
    timeFrame,
    granularity,
    enabled: isReady,
  });

  const metrics = useMemo(
    () =>
      aggregateTimeFrame(
        isCategorized ? toArray(categorizedDatasets) : [],
        toSingle(globalDatasets)
      ),
    [isCategorized, categorizedDatasets, globalDatasets]
  );

  const error = categorizedError || globalError;

  if (error) {
    return <ErrorPage error={error} />;
  }

  if (!isReady) {
    return null;
  }

  const title = `${label} Stats`;

  return (
    <>
      <SeoMetaTags title={title} description={description} />
      <div className="flex flex-col gap-8">
        <Header>{title}</Header>
        <div>{description}</div>
        <TimeseriesControlBar isCategorizedTimeseries={isCategorized} />
        <Component
          variant="detail"
          metrics={metrics}
          categorized={{
            datasets: categorizedDatasets,
            isLoading: isCategorized && isCategorizedLoading,
          }}
          global={{ datasets: globalDatasets, isLoading: isGlobalLoading }}
          hasEthPrice={hasEthPrice}
          blobSize={blobSize}
          gasPerBlob={gasPerBlob}
          isFiltered={isCategorized && isFiltered}
          markers={markers}
        />
      </div>
    </>
  );
};

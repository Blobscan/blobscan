import type { FC } from "react";
import { useMemo } from "react";

import { TimeseriesControlBar } from "~/components/ControlBars/TimeseriesControlBar";
import { DEFAULT_CHART_TIME_FRAME } from "~/components/Selectors";
import { SeoMetaTags } from "~/components/SeoMetaTags";
import { getForkMarkers } from "~/components/TimeseriesCharts/fork-markers";
import { toSingleDataset } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import { useBlobParams } from "~/hooks/useBlobParams";
import { useChain } from "~/hooks/useChain";
import { useIsMainnet } from "~/hooks/useIsMainnet";
import { useStatsFilters } from "~/hooks/useStatsFilters";
import { getAvailableStatsSections } from "~/hooks/useStatsSection";
import { useTimeseriesQuery } from "~/hooks/useTimeseriesQuery";
import { useUrlState } from "~/hooks/useUrlState";
import ErrorPage from "~/pages/_error";
import { routes } from "~/routes";
import type { StatPageName } from "~/routes";
import {
  granularityParamSchema,
  timeFrameParamSchema,
} from "~/schemas/filters";
import { getTimeFrameGranularity, isTimeFrameGranularity } from "~/utils";
import { StatsChartPageHeader } from "./StatsChartPageHeader";
import {
  aggregateTimeFrame,
  aggregateTimeFrameByDimension,
} from "./helpers/metrics";
import { getCategorizedMetrics, getGlobalMetrics } from "./helpers/queries";
import {
  getSectionChartPages,
  STATS_CHART_PAGES,
  STATS_SECTION_CONFIG,
} from "./index";

const timeParamsSchema = timeFrameParamSchema.merge(granularityParamSchema);

function toArray(datasets?: TimeseriesDataset | TimeseriesDataset[]) {
  if (!datasets) {
    return undefined;
  }

  return Array.isArray(datasets) ? datasets : [datasets];
}

export type StatsChartPageProps = {
  /** The chart that the page shows. */
  page: StatPageName;
};

/**
 * The detail page of a stats chart: a control bar with the time frame, the
 * granularity and the filters, the cards of the chart for the selection, and
 * the full chart.
 */
export const StatsChartPage: FC<StatsChartPageProps> = function ({ page }) {
  const { section, label, description, hideFilters } = STATS_CHART_PAGES[page];
  const { Component, isNetworkWide } = STATS_SECTION_CONFIG[section];
  const isCategorized = !isNetworkWide;
  const showFilters = isCategorized && !hideFilters;

  const chain = useChain();
  const hasEthPrice = useIsMainnet();
  const { gasPerBlob } = useBlobParams();
  const { filters, isFiltered: hasUrlFilters } = useStatsFilters();
  // Without the filters, the user cannot see or change a filter of the URL.
  // Thus the page ignores it.
  const isFiltered = showFilters && hasUrlFilters;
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

  const { metrics, dimensionMetrics } = useMemo(() => {
    const categorized = isCategorized ? toArray(categorizedDatasets) : [];
    const global = toSingleDataset(globalDatasets);

    return {
      metrics: aggregateTimeFrame(categorized, global, {
        isFiltered: isCategorized && isFiltered,
      }),
      dimensionMetrics: aggregateTimeFrameByDimension(categorized, global),
    };
  }, [isCategorized, isFiltered, categorizedDatasets, globalDatasets]);

  const error = categorizedError || globalError;

  if (error) {
    return <ErrorPage error={error} />;
  }

  if (!isReady) {
    return null;
  }

  const title = `${label} Stats`;
  // A network without an ETH price has no ETH price tab, so "Stats" opens
  // the stats page on its first tab.
  const isSectionAvailable =
    getAvailableStatsSections(hasEthPrice).includes(section);
  const charts = getSectionChartPages(section).map((name) => ({
    label: STATS_CHART_PAGES[name].label,
    href: routes.statPage(name),
    isCurrent: name === page,
  }));

  return (
    <>
      <SeoMetaTags title={title} description={description} />
      <div className="flex flex-col gap-8">
        <StatsChartPageHeader
          chartLabel={label}
          sectionLink={{
            label: STATS_SECTION_CONFIG[section].label,
            href: isSectionAvailable
              ? routes.statsSection(section)
              : routes.stats,
          }}
          charts={charts}
        />
        <TimeseriesControlBar
          isCategorizedTimeseries={isCategorized}
          showCategoryFilters={showFilters}
        />
        <Component
          variant="detail"
          metrics={metrics}
          dimensionMetrics={dimensionMetrics}
          categorized={{
            datasets: categorizedDatasets,
            isLoading: isCategorized && isCategorizedLoading,
          }}
          global={{ datasets: globalDatasets, isLoading: isGlobalLoading }}
          hasEthPrice={hasEthPrice}
          gasPerBlob={gasPerBlob}
          isFiltered={isCategorized && isFiltered}
          page={page}
          forks={chain?.forks}
          markers={markers}
        />
      </div>
    </>
  );
};

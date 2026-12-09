import type { NextPage } from "next";

import { Header } from "~/components/Header";
import { SeoMetaTags } from "~/components/SeoMetaTags";
import { StatsTabs } from "~/components/Tabs/StatsTabs";
import {
  getOverallDimensionMetrics,
  getOverallMetrics,
} from "~/components/Tabs/StatsTabs/helpers/metrics";
import {
  getCategorizedMetrics,
  getGlobalMetrics,
} from "~/components/Tabs/StatsTabs/helpers/queries";
import { api } from "~/api-client";
import { useBlobParams } from "~/hooks/useBlobParams";
import { useIsMainnet } from "~/hooks/useIsMainnet";
import { useTimeseriesQuery } from "~/hooks/useTimeseriesQuery";
import ErrorPage from "~/pages/_error";

const OVERVIEW_TIME_FRAME = "15d";

const Stats: NextPage = function () {
  // Only mainnet has an ETH price.
  const hasEthPrice = useIsMainnet();
  const { gasPerBlob } = useBlobParams();

  // The overview has no filters: the charts show each rollup and the "other"
  // category.
  const {
    data: categorizedDatasets,
    isLoading: isCategorizedLoading,
    error: categorizedError,
  } = useTimeseriesQuery({
    metrics: getCategorizedMetrics("overview", hasEthPrice),
    categories: ["other"],
    rollups: ["all"],
    timeFrame: OVERVIEW_TIME_FRAME,
  });
  const {
    data: globalDatasets,
    isLoading: isGlobalLoading,
    error: globalError,
  } = useTimeseriesQuery({
    metrics: getGlobalMetrics("overview", hasEthPrice),
    timeFrame: OVERVIEW_TIME_FRAME,
  });
  const { data: overallStats, error: overallStatsError } =
    api.stats.getOverall.useQuery(undefined, {
      refetchOnMount: false,
      refetchOnReconnect: false,
      refetchOnWindowFocus: false,
      select: ({ data }) => data,
    });

  const error = categorizedError || globalError || overallStatsError;

  if (error) {
    return <ErrorPage error={error} />;
  }

  return (
    <>
      <SeoMetaTags
        title="Stats"
        description="Explore comprehensive metrics and stats about blobs, blocks, transactions, gas usage, fees, etc."
      />
      <div className="flex flex-col gap-8">
        <Header>Stats</Header>
        <StatsTabs
          variant="overview"
          metrics={getOverallMetrics(overallStats)}
          dimensionMetrics={getOverallDimensionMetrics(overallStats)}
          categorized={{
            datasets: categorizedDatasets,
            isLoading: isCategorizedLoading,
          }}
          global={{ datasets: globalDatasets, isLoading: isGlobalLoading }}
          hasEthPrice={hasEthPrice}
          gasPerBlob={gasPerBlob}
          isFiltered={false}
        />
      </div>
    </>
  );
};

export default Stats;

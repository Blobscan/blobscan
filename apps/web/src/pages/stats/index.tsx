import type { NextPage } from "next";

import { StatsFilterBar } from "~/components/ControlBars/StatsFilterBar";
import { Header } from "~/components/Header";
import { SeoMetaTags } from "~/components/SeoMetaTags";
import { StatsTabs } from "~/components/Tabs/StatsTabs";
import { SELECTION_BLOB_SPACE_METRICS } from "~/components/Tabs/StatsTabs/helpers/datasets";
import { BLOB_SPACE_CAPACITY_METRICS } from "~/components/TimeseriesCharts/blob-space-capacity";
import { BLOB_USAGE_TOTAL_METRICS } from "~/components/TimeseriesCharts/blob-usage-ranges";
import { api } from "~/api-client";
import { useAggregateOverallStats } from "~/hooks/useAggregateOverallStats";
import { useChain } from "~/hooks/useChain";
import { useIsMainnet } from "~/hooks/useIsMainnet";
import { useStatsFilters } from "~/hooks/useStatsFilters";
import { useStatsSection } from "~/hooks/useStatsSection";
import { useTimeseriesQuery } from "~/hooks/useTimeseriesQuery";
import ErrorPage from "~/pages/_error";

const Stats: NextPage = function () {
  const chain = useChain();
  // Only mainnet has an ETH price.
  const hasEthPrice = useIsMainnet();
  const { section } = useStatsSection(hasEthPrice);
  const { filters, isFiltered } = useStatsFilters();

  // Without a filter, the charts show each rollup and the "other" category.
  const {
    data: categorizedDatasets,
    isLoading: isCategorizedLoading,
    error: categorizedError,
  } = useTimeseriesQuery({
    metrics: [
      "totalBlobs",
      "totalBlobSize",
      "totalBlobUsageSize",
      "totalBlobBaseFee",
      ...(hasEthPrice
        ? (["totalBlobBaseFeeUsd", "totalUsdPricedTransactions"] as const)
        : []),
      "totalTransactions",
      ...SELECTION_BLOB_SPACE_METRICS,
    ],
    categories: isFiltered ? filters.categories : ["other"],
    rollups: isFiltered ? filters.rollups : ["all"],
    timeFrame: "15d",
  });
  const {
    data: globalDatasets,
    isLoading: isGlobalLoading,
    error: globalError,
  } = useTimeseriesQuery({
    metrics: [
      "maxBlobGasPrice",
      "avgBlobGasPrice",
      "minBlobGasPrice",
      "totalBlocks",
      "totalUniqueReceivers",
      "totalUniqueSenders",
      "totalBlobAsCalldataGasUsed",
      "totalBlobGasUsed",
      ...(hasEthPrice
        ? (["maxEthPrice", "avgEthPrice", "minEthPrice"] as const)
        : []),
      "blobSpaceUtilization",
      ...BLOB_SPACE_CAPACITY_METRICS,
      "totalBlobs",
      ...BLOB_USAGE_TOTAL_METRICS,
    ],
    timeFrame: "15d",
  });
  const { data: overallStats, error: overallStatsError } =
    api.stats.getOverall.useQuery(undefined, {
      refetchOnMount: false,
      refetchOnReconnect: false,
      refetchOnWindowFocus: false,
      select: ({ data }) => data,
    });
  const metrics = useAggregateOverallStats(filters, overallStats);

  const blobSize = chain
    ? chain.latestFork.blobParams.bytesPerFieldElement *
      chain.latestFork.blobParams.fieldElementsPerBlob
    : undefined;
  const gasPerBlob = chain?.latestFork.blobParams.gasPerBlob;

  const error = categorizedError || globalError || overallStatsError;

  if (error) {
    return <ErrorPage error={error} />;
  }

  return (
    <>
      <SeoMetaTags
        title="Stats Overview"
        description="Explore comprehensive metrics and stats about blobs, blocks, transactions, gas usage, fees, etc."
      />
      <div className="flex flex-col gap-8">
        <Header>Stats Overview</Header>
        {/* The ETH price is the same for all the network. */}
        {section !== "price" && <StatsFilterBar />}
        <StatsTabs
          metrics={metrics}
          categorized={{
            datasets: categorizedDatasets,
            isLoading: isCategorizedLoading,
          }}
          global={{ datasets: globalDatasets, isLoading: isGlobalLoading }}
          hasEthPrice={hasEthPrice}
          blobSize={blobSize}
          gasPerBlob={gasPerBlob}
          isFiltered={isFiltered}
        />
      </div>
    </>
  );
};

export default Stats;

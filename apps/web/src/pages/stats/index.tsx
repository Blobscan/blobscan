import type { NextPage } from "next";

import { StatsFilterBar } from "~/components/ControlBars/StatsFilterBar";
import { Header } from "~/components/Header";
import { SeoMetaTags } from "~/components/SeoMetaTags";
import { StatsTabs, useStatsSection } from "~/components/Tabs/StatsTabs";
import { api } from "~/api-client";
import { useAggregateOverallStats } from "~/hooks/useAggregateOverallStats";
import { useChain } from "~/hooks/useChain";
import { useIsMainnet } from "~/hooks/useIsMainnet";
import { useTimeseriesQuery } from "~/hooks/useTimeseriesQuery";
import { useUrlState } from "~/hooks/useUrlState";
import ErrorPage from "~/pages/_error";
import { categoriesParamSchema, rollupsSchema } from "~/schemas/filters";

const filterParamsSchema = categoriesParamSchema.merge(rollupsSchema);

const Stats: NextPage = function () {
  const chain = useChain();
  const isMainnet = useIsMainnet();
  const { section } = useStatsSection(isMainnet);
  const { state } = useUrlState(filterParamsSchema);
  const filterCategories = state?.categories;
  const filterRollups = state?.rollups;
  const isFiltered = Boolean(filterCategories?.length || filterRollups?.length);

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
      "totalBlobGasUsed",
      "totalBlobBaseFee",
      ...(isMainnet ? (["totalBlobBaseFeeUsd"] as const) : []),
      "totalTransactions",
      "totalUniqueReceivers",
      "totalUniqueSenders",
      "totalBlobAsCalldataGasUsed",
    ],
    categories: isFiltered ? filterCategories : ["other"],
    rollups: isFiltered ? filterRollups : ["all"],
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
      "avgBlobBaseFee",
      ...(isMainnet ? (["totalUsdPricedTransactions"] as const) : []),
      "avgBlobMaxFee",
      ...(isMainnet ? (["totalBlobBaseFeeUsd"] as const) : []),
      "totalTransactions",
      "totalBlocks",
      "totalUniqueReceivers",
      "totalUniqueSenders",
      "totalBlobAsCalldataGasUsed",
      "totalBlobGasUsed",
      ...(isMainnet
        ? (["maxEthPrice", "avgEthPrice", "minEthPrice"] as const)
        : []),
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
  const metrics = useAggregateOverallStats(
    { categories: filterCategories, rollups: filterRollups },
    overallStats
  );

  const blobSize = chain
    ? chain.latestFork.blobParams.bytesPerFieldElement *
      chain.latestFork.blobParams.fieldElementsPerBlob
    : undefined;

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
          categorizedDatasets={categorizedDatasets}
          isCategorizedLoading={isCategorizedLoading}
          globalDatasets={globalDatasets}
          isGlobalLoading={isGlobalLoading}
          isMainnet={isMainnet}
          blobSize={blobSize}
          isFiltered={isFiltered}
        />
      </div>
    </>
  );
};

export default Stats;

import type { NextPage } from "next";

import { TimeseriesChartPage } from "~/components/TimeseriesChartPage";
import { BlobUsageSizeDistributionChart } from "~/components/TimeseriesCharts/BlobUsageSizeDistributionChart";

const BlobUsageSizeDistribution: NextPage = function () {
  return (
    <TimeseriesChartPage
      chart={BlobUsageSizeDistributionChart}
      description={(period) =>
        `This chart shows the share of the blobs posted per ${period} in each usage size range. The usage size is the size of the blob data after trailing zero bytes are removed.`
      }
      title="Blob Usage Size Distribution"
    />
  );
};

export default BlobUsageSizeDistribution;

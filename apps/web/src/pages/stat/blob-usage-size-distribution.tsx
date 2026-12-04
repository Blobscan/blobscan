import type { NextPage } from "next";

import { TimeseriesChartPage } from "~/components/TimeseriesChartPage";
import { BlobUsageSizeDistributionChart } from "~/components/TimeseriesCharts/BlobUsageSizeDistributionChart";

const BlobUsageSizeDistribution: NextPage = function () {
  return (
    <TimeseriesChartPage
      chart={BlobUsageSizeDistributionChart}
      description={(period) =>
        `This chart shows the share of the blobs posted per ${period} in each usage size range. The usage size is the size of the blob data after trailing zero bytes are removed. It shows how full a blob is, not how much of its data is useful to an application: a blob can contain padding or other data that the application does not use.`
      }
      title="Blob Usage Size Distribution"
    />
  );
};

export default BlobUsageSizeDistribution;

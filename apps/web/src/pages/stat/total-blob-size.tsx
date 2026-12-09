import type { NextPage } from "next";

import { TimeseriesChartPage } from "~/components/TimeseriesChartPage";
import { TotalBlobSizeChart } from "~/components/TimeseriesCharts/TotalBlobSizeChart";

const TotalBlobSize: NextPage = function () {
  return (
    <TimeseriesChartPage
      chart={TotalBlobSizeChart}
      description={(period) =>
        `This chart shows the total amount of blob data posted per ${period}, broken down by category and rollup.`
      }
      title="Total Blob Size Stats"
      isCategorizedTimeseries
      hideCategoryFilters
    />
  );
};

export default TotalBlobSize;

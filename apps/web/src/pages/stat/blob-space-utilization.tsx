import type { NextPage } from "next";

import { TimeseriesChartPage } from "~/components/TimeseriesChartPage";
import { BlobSpaceUtilizationChart } from "~/components/TimeseriesCharts/BlobSpaceUtilizationChart";

const BlobSpaceUtilization: NextPage = function () {
  return (
    <TimeseriesChartPage
      chart={BlobSpaceUtilizationChart}
      description={(period) =>
        `This chart shows the blob gas used per ${period} as a percentage of the blob gas limit of all the blocks of the ${period}, together with the blob gas target.`
      }
      title="Blob Space Utilization"
      showForkMarkers
    />
  );
};

export default BlobSpaceUtilization;

import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const BlobSpaceUtilizationStats: NextPage = function () {
  return <StatsSectionPage page="blob-space-utilization" />;
};

export default BlobSpaceUtilizationStats;

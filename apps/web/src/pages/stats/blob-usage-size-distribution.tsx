import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const BlobUsageSizeDistributionStats: NextPage = function () {
  return <StatsSectionPage page="blob-usage-size-distribution" />;
};

export default BlobUsageSizeDistributionStats;

import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const BlobUsageStats: NextPage = function () {
  return <StatsSectionPage section="usage" />;
};

export default BlobUsageStats;

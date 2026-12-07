import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const TotalBlobUsageSizeStats: NextPage = function () {
  return <StatsSectionPage page="total-blob-usage-size" />;
};

export default TotalBlobUsageSizeStats;

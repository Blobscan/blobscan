import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const TotalBlocksStats: NextPage = function () {
  return <StatsSectionPage page="total-blocks" />;
};

export default TotalBlocksStats;

import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const FeesStats: NextPage = function () {
  return <StatsSectionPage page="fees" />;
};

export default FeesStats;

import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const FeesStats: NextPage = function () {
  return <StatsSectionPage section="fees" />;
};

export default FeesStats;

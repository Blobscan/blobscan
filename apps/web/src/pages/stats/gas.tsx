import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const GasStats: NextPage = function () {
  return <StatsSectionPage section="gas" />;
};

export default GasStats;

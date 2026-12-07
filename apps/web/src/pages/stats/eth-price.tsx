import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const EthPriceStats: NextPage = function () {
  return <StatsSectionPage section="price" />;
};

export default EthPriceStats;

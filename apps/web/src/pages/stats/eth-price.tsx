import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const EthPriceStats: NextPage = function () {
  return <StatsSectionPage page="eth-price" />;
};

export default EthPriceStats;

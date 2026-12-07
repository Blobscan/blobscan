import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const TotalTransactionsStats: NextPage = function () {
  return <StatsSectionPage page="total-transactions" />;
};

export default TotalTransactionsStats;

import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const TransactionsStats: NextPage = function () {
  return <StatsSectionPage section="transactions" />;
};

export default TransactionsStats;

import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const TotalBlobGasUsedStats: NextPage = function () {
  return <StatsSectionPage page="total-blob-gas-used" />;
};

export default TotalBlobGasUsedStats;

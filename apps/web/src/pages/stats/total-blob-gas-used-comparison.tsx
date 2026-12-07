import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const TotalBlobGasUsedComparisonStats: NextPage = function () {
  return <StatsSectionPage page="total-blob-gas-used-comparison" />;
};

export default TotalBlobGasUsedComparisonStats;

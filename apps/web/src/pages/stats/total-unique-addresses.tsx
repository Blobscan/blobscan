import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const TotalUniqueAddressesStats: NextPage = function () {
  return <StatsSectionPage page="total-unique-addresses" />;
};

export default TotalUniqueAddressesStats;

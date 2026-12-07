import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const BlobGasPriceStats: NextPage = function () {
  return <StatsSectionPage page="blob-gas-price" />;
};

export default BlobGasPriceStats;

import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const BlobsStats: NextPage = function () {
  return <StatsSectionPage page="blobs" />;
};

export default BlobsStats;

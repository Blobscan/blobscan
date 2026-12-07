import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const BlobsStats: NextPage = function () {
  return <StatsSectionPage section="blobs" />;
};

export default BlobsStats;

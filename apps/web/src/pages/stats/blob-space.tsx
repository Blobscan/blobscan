import type { NextPage } from "next";

import { StatsSectionPage } from "~/components/Tabs/StatsTabs/StatsSectionPage";

const BlobSpaceStats: NextPage = function () {
  return <StatsSectionPage section="space" />;
};

export default BlobSpaceStats;

import type { NextPage } from "next";

import { RankingTablePage } from "~/components/Rankings/RankingTablePage";

const RollupRankings: NextPage = function () {
  return <RankingTablePage entity="rollup" />;
};

export default RollupRankings;

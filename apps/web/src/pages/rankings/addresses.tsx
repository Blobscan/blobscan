import type { NextPage } from "next";

import { RankingTablePage } from "~/components/Rankings/RankingTablePage";

const AddressRankings: NextPage = function () {
  return <RankingTablePage entity="address" />;
};

export default AddressRankings;

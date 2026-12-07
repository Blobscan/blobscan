import type {
  GetStaticPaths,
  GetStaticProps,
  InferGetStaticPropsType,
  NextPage,
} from "next";

import { StatsChartPage } from "~/components/Tabs/StatsTabs/StatsChartPage";
import { STAT_PAGE_NAMES } from "~/routes";
import type { StatPageName } from "~/routes";

type StatsChartPageProps = { page: StatPageName };

// Each chart of the stats sections has a detail page. An unknown name gives
// the 404 page.
export const getStaticPaths = (async () => ({
  paths: STAT_PAGE_NAMES.map((page) => ({ params: { page } })),
  fallback: false,
})) satisfies GetStaticPaths;

export const getStaticProps = (async ({ params }) => ({
  props: { page: params?.page as StatPageName },
})) satisfies GetStaticProps<StatsChartPageProps>;

const StatsChart: NextPage<InferGetStaticPropsType<typeof getStaticProps>> =
  function ({ page }) {
    return <StatsChartPage page={page} />;
  };

export default StatsChart;

import type { NextPage } from "next";

import { Card } from "~/components/Cards/Card";
import { Header } from "~/components/Header";
import { HelpIcon } from "~/components/HelpIcon";
import { BlobSpaceShareTreemap } from "~/components/Rankings/BlobSpaceShareTreemap";
import {
  RankingCard,
  RankingErrorMessage,
} from "~/components/Rankings/RankingCard";
import { RankingWindowDates } from "~/components/Rankings/RankingWindowDates";
import {
  RANKING_METRICS,
  RANKING_QUERY_OPTIONS,
} from "~/components/Rankings/helpers";
import {
  RANKING_TIME_FRAME_NAMES,
  RankingCategorySelector,
  RankingTimeFrameSelector,
} from "~/components/Selectors";
import { SeoMetaTags } from "~/components/SeoMetaTags";
import { api } from "~/api-client";
import { useIsMainnet } from "~/hooks/useIsMainnet";
import { useUrlState } from "~/hooks/useUrlState";
import {
  DEFAULT_RANKING_CATEGORY,
  DEFAULT_RANKING_TIME_FRAME,
  rankingMetricSchema,
  rankingsParamsSchema,
} from "~/schemas/rankings";
import type {
  RankingMetric,
  RankingCategory,
  RankingTimeFrame,
} from "~/schemas/rankings";

// The number of rows of a ranking card.
const CARD_ROW_COUNT = 10;
// The treemap shows as many entities as the API gives in one page. One
// more tile shows the entities after them.
const TREEMAP_ROW_COUNT = 50;

const TREEMAP_DESCRIPTIONS: Record<RankingCategory, string> = {
  rollup:
    'The part of the blob gas of the window that each rollup used. The tile "Other" shows the senders with no rollup label.',
  other:
    "The blob gas of the window that each sender with no rollup label used. The chart does not show the rollups. Each percentage is a part of the network total.",
};

// The start of the sentence that describes the page.
const CATEGORY_DESCRIPTIONS: Record<RankingCategory, string> = {
  rollup: "The rollups that use the most blob space",
  other:
    "The sender addresses with no rollup label that use the most blob space",
};

/** The rankings that a category shows. */
const CATEGORY_RANKINGS = {
  rollup: { entity: "rollup" },
  // The sender addresses with no rollup label.
  other: { entity: "address", category: "other" },
} as const satisfies Record<RankingCategory, object>;

/**
 * Gets the ranking by blobs that gives the tiles of the treemap. The page
 * also reads the dates of the window from it. The two callers have the same
 * input, so the page makes one request.
 */
function useTreemapRanking(
  category: RankingCategory,
  timeFrame: RankingTimeFrame,
  enabled: boolean
) {
  return api.rankings.get.useQuery(
    {
      ...CATEGORY_RANKINGS[category],
      metric: "blobs",
      timeFrame,
      ps: TREEMAP_ROW_COUNT,
    },
    { enabled, ...RANKING_QUERY_OPTIONS }
  );
}

type RankingsContentProps = {
  timeFrame: RankingTimeFrame;
  hasEthPrice: boolean;
  /** False until the page has read the URL. */
  enabled: boolean;
};

/**
 * A ranking card that gets its rows. Each card makes its own request, so a
 * slow ranking does not stop the other cards.
 */
function RankingCardQuery({
  category,
  metric,
  timeFrame,
  hasEthPrice,
  enabled,
}: RankingsContentProps & {
  category: RankingCategory;
  metric: RankingMetric;
}) {
  const { data, isLoading, isError } = api.rankings.get.useQuery(
    { ...CATEGORY_RANKINGS[category], metric, timeFrame, ps: CARD_ROW_COUNT },
    { enabled, ...RANKING_QUERY_OPTIONS }
  );

  return (
    <RankingCard
      title={RANKING_METRICS[metric].label}
      description={RANKING_METRICS[metric].description}
      metric={metric}
      entity={CATEGORY_RANKINGS[category].entity}
      items={data?.items}
      isSharePartial={data?.isSharePartial}
      isLoading={!enabled || isLoading}
      isError={isError}
      hasEthPrice={hasEthPrice}
    />
  );
}

/** The four ranking cards of a category, one for each metric. */
function RankingCards({
  category,
  ...props
}: RankingsContentProps & { category: RankingCategory }) {
  return (
    <>
      {rankingMetricSchema.options.map((metric) => (
        <RankingCardQuery
          key={metric}
          category={category}
          metric={metric}
          {...props}
        />
      ))}
    </>
  );
}

function BlobSpaceShareCard({
  category,
  timeFrame,
  enabled,
}: Pick<RankingsContentProps, "timeFrame" | "enabled"> & {
  category: RankingCategory;
}) {
  const { data, isLoading, isError } = useTreemapRanking(
    category,
    timeFrame,
    enabled
  );

  return (
    <Card
      dense
      header={
        <h3 className="flex items-center gap-1.5 text-base">
          Blob space share
          <HelpIcon description={TREEMAP_DESCRIPTIONS[category]} />
        </h3>
      }
    >
      {isError ? (
        <RankingErrorMessage className="h-64 sm:h-80" />
      ) : (
        <BlobSpaceShareTreemap
          ranking={data}
          entity={CATEGORY_RANKINGS[category].entity}
          isLoading={!enabled || isLoading}
        />
      )}
    </Card>
  );
}

/** The four ranking cards of a category and, below them, the treemap. */
function CategoryRankings({
  category,
  ...props
}: RankingsContentProps & { category: RankingCategory }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <RankingCards category={category} {...props} />
      <div className="lg:col-span-2">
        <BlobSpaceShareCard category={category} {...props} />
      </div>
    </div>
  );
}

const Rankings: NextPage = function () {
  // Only mainnet has an ETH price.
  const hasEthPrice = useIsMainnet();
  const { state, updateState, isReady } = useUrlState(rankingsParamsSchema);
  const timeFrame = state?.timeFrame ?? DEFAULT_RANKING_TIME_FRAME;
  const category = state?.category ?? DEFAULT_RANKING_CATEGORY;
  const windowName = RANKING_TIME_FRAME_NAMES[timeFrame];
  const { data: windowRanking } = useTreemapRanking(
    category,
    timeFrame,
    isReady
  );

  return (
    <>
      <SeoMetaTags
        title="Rankings"
        description="See the rollups and the other senders that use the most blob space, in the order of their blobs, blob transactions, fees and blob usage size."
      />
      <div className="flex flex-col gap-8">
        <div className="flex min-w-0 flex-col gap-1">
          <Header>Rankings</Header>
          <p className="text-sm text-contentSecondary-light dark:text-contentSecondary-dark">
            {CATEGORY_DESCRIPTIONS[category]} in the last {windowName}, with
            their rank movement from the {windowName} before.
          </p>
        </div>

        {/* The bar has the style of the control bars of the app. A change
            applies immediately, so the bar has no Apply button. */}
        <Card compact>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-row gap-2">
              <div className="w-20 shrink-0 sm:w-24">
                <RankingTimeFrameSelector
                  selected={timeFrame}
                  onChange={(nextTimeFrame) =>
                    updateState({ timeFrame: nextTimeFrame })
                  }
                />
              </div>
              <div className="min-w-0 flex-1 sm:w-40 sm:flex-none">
                <RankingCategorySelector
                  selected={category}
                  onChange={(nextCategory) =>
                    updateState({ category: nextCategory })
                  }
                />
              </div>
            </div>
            <RankingWindowDates window={windowRanking?.window} />
          </div>
        </Card>

        <CategoryRankings
          // A new category shows its own loading state and reveals its rows.
          key={category}
          category={category}
          timeFrame={timeFrame}
          hasEthPrice={hasEthPrice ?? false}
          enabled={isReady}
        />
      </div>
    </>
  );
};

export default Rankings;

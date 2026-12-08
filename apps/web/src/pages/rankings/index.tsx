import type { NextPage } from "next";

import { Card } from "~/components/Cards/Card";
import { MetricCard } from "~/components/Cards/MetricCard";
import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { Header } from "~/components/Header";
import { HelpIcon } from "~/components/HelpIcon";
import { BlobSpaceShareTreemap } from "~/components/Rankings/BlobSpaceShareTreemap";
import { RankingCard } from "~/components/Rankings/RankingCard";
import {
  getEfficiency,
  RANKED_ENTITY_LABELS,
  RANKING_METRIC_DESCRIPTIONS,
  RANKING_METRIC_LABELS,
  RANKING_QUERY_OPTIONS,
} from "~/components/Rankings/helpers";
import type {
  RankedEntityType,
  RankingMetrics,
} from "~/components/Rankings/helpers";
import {
  RANKING_TIME_FRAME_NAMES,
  RankingTimeFrameSelector,
} from "~/components/Selectors/RankingTimeFrameSelector";
import { SeoMetaTags } from "~/components/SeoMetaTags";
import { buildFeeValues } from "~/components/Tabs/StatsTabs/helpers/cards";
import { api } from "~/api-client";
import { useIsMainnet } from "~/hooks/useIsMainnet";
import { useUrlState } from "~/hooks/useUrlState";
import ErrorPage from "~/pages/_error";
import { routes } from "~/routes";
import {
  DEFAULT_RANKING_TIME_FRAME,
  rankingMetricSchema,
  rankingTimeFrameParamSchema,
} from "~/schemas/rankings";
import type { RankingMetric, RankingTimeFrame } from "~/schemas/rankings";

// The number of rows of a ranking card.
const CARD_ROW_COUNT = 10;
// The treemap shows all the rollups. This is the maximum page size of the
// API.
const TREEMAP_ROW_COUNT = 50;

const TREEMAP_DESCRIPTION =
  'The part of the blob gas of the window that each rollup used. The tile "Other" shows the senders with no rollup label.';

const VIEW_ALL_ROUTES = {
  rollup: routes.rollupRankings,
  address: routes.addressRankings,
} satisfies Record<RankedEntityType, unknown>;

/**
 * The cards with the network totals of the window. A value that is not set
 * shows as a placeholder while the totals load.
 */
function getTotalCards(
  totals: RankingMetrics | undefined,
  hasEthPrice: boolean | undefined
): MetricCardProps[] {
  // The total fee is null when some transactions have no execution fee
  // data. The card then shows the blob fee.
  const isTotalFeeAvailable = !totals || totals.totalFee !== null;
  const efficiency = totals ? getEfficiency(totals) : null;

  return [
    {
      name: "Blobs",
      metric: { primary: { value: totals?.totalBlobs } },
    },
    {
      name: "Blob transactions",
      metric: { primary: { value: totals?.totalTransactions } },
    },
    {
      name: isTotalFeeAvailable ? "Total fee" : "Blob fees",
      description: isTotalFeeAvailable
        ? "The blob fee, the execution base fee and the priority fee of the blob transactions in the window."
        : "The total fee is not available, because some transactions have no execution fee data. This value is the blob fee only.",
      ...buildFeeValues(
        hasEthPrice,
        {
          eth: totals
            ? isTotalFeeAvailable
              ? totals.totalFee
              : totals.totalBlobBaseFee
            : undefined,
          usd: isTotalFeeAvailable
            ? totals?.totalFeeUsd
            : totals?.totalBlobBaseFeeUsd,
        },
        !totals
      ),
    },
    {
      name: "Blob usage size",
      description:
        "The size of the blob data. The percentage is the efficiency: the blob usage size divided by the blob size.",
      metric: {
        primary: { value: totals?.totalBlobUsageSize, type: "bytes" },
        secondary:
          efficiency === null
            ? undefined
            : { value: efficiency, type: "percentage", label: "efficiency" },
      },
    },
  ];
}

/**
 * A ranking card that gets its rows. Each card makes its own request, so a
 * slow ranking does not stop the other cards.
 */
function RankingCardQuery({
  entity,
  metric,
  timeFrame,
  hasEthPrice,
  enabled,
}: {
  entity: RankedEntityType;
  metric: RankingMetric;
  timeFrame: RankingTimeFrame;
  hasEthPrice: boolean;
  enabled: boolean;
}) {
  const { data, isLoading, isError } = api.rankings.get.useQuery(
    { entity, metric, timeFrame, ps: CARD_ROW_COUNT },
    { enabled, ...RANKING_QUERY_OPTIONS }
  );
  const title = RANKING_METRIC_LABELS[metric];

  return (
    <RankingCard
      title={title}
      description={RANKING_METRIC_DESCRIPTIONS[metric]}
      metric={metric}
      items={data?.items}
      isLoading={!enabled || isLoading}
      isError={isError}
      hasEthPrice={hasEthPrice}
      viewAllHref={VIEW_ALL_ROUTES[entity]({ timeFrame, metric })}
      viewAllLabel={`View all ${RANKED_ENTITY_LABELS[
        entity
      ].plural.toLowerCase()} by ${title.toLowerCase()}`}
    />
  );
}

function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="text-xl font-semibold">
      {children}
    </h2>
  );
}

const Rankings: NextPage = function () {
  // Only mainnet has an ETH price.
  const hasEthPrice = useIsMainnet();
  const { state, updateState, isReady } = useUrlState(
    rankingTimeFrameParamSchema
  );
  const timeFrame = state?.timeFrame ?? DEFAULT_RANKING_TIME_FRAME;
  // This request gives the totals of the window and the tiles of the
  // treemap.
  const {
    data: blobSpaceRanking,
    isLoading: isBlobSpaceLoading,
    error,
  } = api.rankings.get.useQuery(
    { entity: "rollup", metric: "blobs", timeFrame, ps: TREEMAP_ROW_COUNT },
    { enabled: isReady, ...RANKING_QUERY_OPTIONS }
  );

  if (error) {
    return <ErrorPage error={error} />;
  }

  const windowName = RANKING_TIME_FRAME_NAMES[timeFrame];
  const cardProps = {
    timeFrame,
    hasEthPrice: hasEthPrice ?? false,
    enabled: isReady,
  };

  return (
    <>
      <SeoMetaTags
        title="Rankings"
        description="See the rollups and the sender addresses that use the most blob space, in the order of their blobs, blob transactions, fees and blob usage size."
      />
      <div className="flex flex-col gap-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <Header>Rankings</Header>
            <p className="text-sm text-contentSecondary-light dark:text-contentSecondary-dark">
              The last {windowName}. The rank movement compares this window with
              the {windowName} before it.
            </p>
          </div>
          <div className="w-24 shrink-0">
            <RankingTimeFrameSelector
              selected={timeFrame}
              onChange={(nextTimeFrame) =>
                updateState({ timeFrame: nextTimeFrame })
              }
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {getTotalCards(blobSpaceRanking?.totals, hasEthPrice).map((card) => (
            <MetricCard key={card.name} {...card} />
          ))}
        </div>

        <section
          aria-labelledby="rollup-rankings"
          className="flex flex-col gap-4"
        >
          <SectionTitle id="rollup-rankings">Rollups</SectionTitle>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="lg:col-span-2">
              <Card
                dense
                header={
                  <h3 className="flex items-center gap-1.5 text-base">
                    Blob space share
                    <HelpIcon description={TREEMAP_DESCRIPTION} />
                  </h3>
                }
              >
                <BlobSpaceShareTreemap
                  ranking={blobSpaceRanking}
                  isLoading={!isReady || isBlobSpaceLoading}
                />
              </Card>
            </div>
            {rankingMetricSchema.options.map((metric) => (
              <RankingCardQuery
                key={metric}
                entity="rollup"
                metric={metric}
                {...cardProps}
              />
            ))}
          </div>
        </section>

        <section
          aria-labelledby="address-rankings"
          className="flex flex-col gap-4"
        >
          <SectionTitle id="address-rankings">Sender addresses</SectionTitle>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {rankingMetricSchema.options.map((metric) => (
              <RankingCardQuery
                key={metric}
                entity="address"
                metric={metric}
                {...cardProps}
              />
            ))}
          </div>
        </section>
      </div>
    </>
  );
};

export default Rankings;

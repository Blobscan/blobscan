import type { FC } from "react";
import { useMemo } from "react";

import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import { toSingleDataset } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import { BlobsChart, getBlobMetricQuery, useBlobMetric } from "./BlobsChart";
import { PeriodRangeBar } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { combineSelection, fillEmptyPeriods } from "./helpers/datasets";
import { getPeriodAverage, getPeriodValueExtremes } from "./helpers/periods";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsSectionProps } from "./types";

const UNIQUE_BLOBS_DESCRIPTION =
  "The number of distinct blobs that first appear in the selected period, identified by their versioned hashes.";

const UNIQUE_BLOBS_BAR_DESCRIPTION =
  "The bar shows the periods of the time frame with the lowest and the highest numbers, and the dot shows the average of one period.";

const UNIQUE_BLOBS_FILTER_DESCRIPTION =
  "A blob that first appears in transactions of two selected categories or rollups is counted in each of them.";

/**
 * The unique blobs of each period of the time frame, for the bar of the
 * card. Only a detail page has the periods of its time frame. Without a
 * filter, the global row has the number with no blob counted two times. With
 * a filter, it is the sum of the selected rows, and a period where the
 * selection has no row has zero.
 */
function useUniqueBlobsPeriods({
  variant,
  categorized,
  global,
  isFiltered,
}: StatsSectionProps): TimeseriesDataset | undefined {
  const { datasets: categorizedDatasets } = categorized;
  const { datasets: globalDatasets } = global;

  return useMemo(() => {
    if (variant !== "detail") {
      return undefined;
    }

    const globalDataset = toSingleDataset(globalDatasets);

    if (!isFiltered) {
      return globalDataset;
    }

    const selection = combineSelection(categorizedDatasets, [
      "totalUniqueBlobs",
    ]);

    return selection && globalDataset
      ? fillEmptyPeriods(selection, globalDataset, ["totalUniqueBlobs"])
      : undefined;
  }, [variant, categorizedDatasets, globalDatasets, isFiltered]);
}

function getBlobsCards(
  { variant, metrics, categorized, global, isFiltered }: StatsSectionProps,
  uniqueBlobs?: TimeseriesDataset
): MetricsSectionCard[] {
  return [
    {
      name: "Total Blobs",
      description:
        "The number of blobs in the selected scope. Repeated blobs are counted each time they appear.",
      metric: { primary: { value: metrics?.totalBlobs } },
    },
    {
      name: "Total Unique Blobs",
      description: [
        UNIQUE_BLOBS_DESCRIPTION,
        ...(variant === "detail" ? [UNIQUE_BLOBS_BAR_DESCRIPTION] : []),
        ...(isFiltered ? [UNIQUE_BLOBS_FILTER_DESCRIPTION] : []),
      ].join(" "),
      metric: { primary: { value: metrics?.totalUniqueBlobs } },
      // Only a detail page has the periods of its time frame. The overview
      // cards are all-time values, and its charts show only the last days.
      footer:
        variant === "detail" ? (
          <PeriodRangeBar
            average={getPeriodAverage(uniqueBlobs, "totalUniqueBlobs")}
            extremes={getPeriodValueExtremes(uniqueBlobs, "totalUniqueBlobs")}
            isLoading={!metrics || categorized.isLoading || global.isLoading}
            unit="blobs"
            ariaLabel="Unique blobs per period range"
          />
        ) : undefined,
    },
    {
      name: "Total Blob Size",
      description: "The total size of blobs, including padding bytes.",
      metric: { primary: { value: metrics?.totalBlobSize, type: "bytes" } },
    },
  ];
}

export const BlobsTab: FC<StatsSectionProps> = function (props) {
  const { variant, categorized } = props;
  const { metric, setMetric } = useBlobMetric(variant);
  const uniqueBlobs = useUniqueBlobsPeriods(props);

  return (
    <StatsViewsLayout
      section={props}
      views={[
        {
          page: "blobs",
          cards: getBlobsCards(props, uniqueBlobs),
          chart: (
            <BlobsChart
              {...buildChartProps(variant, categorized, "blobs", {
                query: getBlobMetricQuery(metric),
              })}
              metric={metric}
              onMetricChange={setMetric}
            />
          ),
        },
      ]}
    />
  );
};

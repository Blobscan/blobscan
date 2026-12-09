import type { FC } from "react";
import { useMemo } from "react";

import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import { combineDatasets } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import { BlobsChart, getBlobMetricQuery, useBlobMetric } from "./BlobsChart";
import { PeriodRangeBar } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { getPeriodAverage, getPeriodValueExtremes } from "./helpers/periods";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsSectionProps } from "./types";

const UNIQUE_BLOBS_DESCRIPTION =
  "The number of distinct blobs that first appear in the selected period, identified by their versioned hashes.";

/**
 * Adds the unique blobs of the selected categories and rollups into one
 * dataset, with the unique blobs of each period.
 */
function combineUniqueBlobs(
  datasets?: TimeseriesDataset | TimeseriesDataset[]
): TimeseriesDataset | undefined {
  if (!datasets) {
    return undefined;
  }

  return combineDatasets(Array.isArray(datasets) ? datasets : [datasets], [
    "totalUniqueBlobs",
  ]);
}

function getBlobsCards(
  { variant, metrics, categorized }: StatsSectionProps,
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
      description:
        variant === "detail"
          ? `${UNIQUE_BLOBS_DESCRIPTION} The bar shows the periods of the time frame with the lowest and the highest numbers, and the dot shows the average of one period.`
          : UNIQUE_BLOBS_DESCRIPTION,
      metric: { primary: { value: metrics?.totalUniqueBlobs } },
      // Only a detail page has the periods of its time frame. The overview
      // cards are all-time values, and its charts show only the last days.
      footer:
        variant === "detail" ? (
          <PeriodRangeBar
            average={getPeriodAverage(uniqueBlobs, "totalUniqueBlobs")}
            extremes={getPeriodValueExtremes(uniqueBlobs, "totalUniqueBlobs")}
            isLoading={!metrics || categorized.isLoading}
            unit="blobs"
            ariaLabel="Unique blobs of one period range"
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
  const periodDatasets =
    variant === "detail" ? categorized.datasets : undefined;
  const uniqueBlobs = useMemo(
    () => combineUniqueBlobs(periodDatasets),
    [periodDatasets]
  );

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

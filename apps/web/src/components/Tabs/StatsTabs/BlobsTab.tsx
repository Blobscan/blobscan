import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { BlobsChart, getBlobMetricQuery, useBlobMetric } from "./BlobsChart";
import { buildChartProps } from "./helpers/charts";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsSectionProps } from "./types";

function getBlobsCards({ metrics }: StatsSectionProps): MetricCardProps[] {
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
        "The number of distinct blobs that first appear in the selected period, identified by their versioned hashes.",
      metric: { primary: { value: metrics?.totalUniqueBlobs } },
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

  return (
    <StatsViewsLayout
      section={props}
      views={[
        {
          page: "blobs",
          cards: getBlobsCards(props),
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

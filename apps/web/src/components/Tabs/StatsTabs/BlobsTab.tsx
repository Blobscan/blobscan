import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { BlobsChart, getBlobMetricQuery, useBlobMetric } from "./BlobsChart";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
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
    {
      name: "Total Blob Gas Used",
      description:
        "The total blob gas used. Blob gas is separate from execution gas.",
      metric: { primary: { value: metrics?.totalBlobGasUsed } },
    },
  ];
}

export const BlobsTab: FC<StatsSectionProps> = function (props) {
  const { variant, categorized } = props;
  const { metric, setMetric } = useBlobMetric(variant);

  return (
    <MetricsSectionLayout
      cards={getBlobsCards(props)}
      chartColumns={CHART_COLUMNS[variant]}
    >
      <BlobsChart
        {...buildChartProps(variant, categorized, "blobs", {
          query: getBlobMetricQuery(metric),
        })}
        metric={metric}
        onMetricChange={setMetric}
      />
    </MetricsSectionLayout>
  );
};

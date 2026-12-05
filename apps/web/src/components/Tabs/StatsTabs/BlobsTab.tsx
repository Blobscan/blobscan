import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { TotalBlobsChart } from "~/components/TimeseriesCharts/TotalBlobsChart";
import { buildChartControls, CHART_PROPS } from "./helpers";
import type { StatsSectionProps } from "./types";

export function getBlobsCards({
  metrics,
}: StatsSectionProps): MetricCardProps[] {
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
  ];
}

export const BlobsTab: FC<StatsSectionProps> = function (props) {
  return (
    <MetricsSectionLayout cards={getBlobsCards(props)}>
      <TotalBlobsChart
        {...CHART_PROPS}
        dataset={props.categorizedDatasets}
        isLoading={props.isCategorizedLoading}
        headerControls={buildChartControls("total-blobs")}
      />
    </MetricsSectionLayout>
  );
};

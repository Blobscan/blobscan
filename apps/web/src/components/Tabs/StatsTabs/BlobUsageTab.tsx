import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { TotalBlobSizeChart } from "~/components/TimeseriesCharts/TotalBlobSizeChart";
import { TotalBlobUsageSizeChart } from "~/components/TimeseriesCharts/TotalBlobUsageSizeChart";
import { calculatePercentage } from "~/utils";
import { buildChartControls, CHART_PROPS } from "./helpers";
import type { StatsSectionProps } from "./types";

export function getBlobUsageCards({
  metrics,
  blobSize,
}: StatsSectionProps): MetricCardProps[] {
  const avgBlobUsageSize = metrics?.avgBlobUsageSize;

  return [
    {
      name: "Total Blob Size",
      description: "The total size of blobs, including padding bytes.",
      metric: { primary: { value: metrics?.totalBlobSize, type: "bytes" } },
    },
    {
      name: "Total Blob Usage Size",
      description:
        "The total size of blob data after trailing zero bytes are removed.",
      metric: {
        primary: { value: metrics?.totalBlobUsageSize, type: "bytes" },
      },
    },
    {
      name: "Avg. Blob Usage Size",
      description:
        "The average blob size after trailing zero bytes are removed. The percentage compares this size with the full blob size.",
      metric: {
        primary: { value: avgBlobUsageSize, type: "bytes" },
        secondary:
          blobSize && avgBlobUsageSize
            ? {
                value: calculatePercentage(avgBlobUsageSize, blobSize, {
                  decimals: 2,
                }),
                type: "percentage",
              }
            : undefined,
      },
    },
  ];
}

export const BlobUsageTab: FC<StatsSectionProps> = function (props) {
  const { categorizedDatasets, isCategorizedLoading } = props;

  return (
    <MetricsSectionLayout cards={getBlobUsageCards(props)}>
      <TotalBlobSizeChart
        {...CHART_PROPS}
        dataset={categorizedDatasets}
        isLoading={isCategorizedLoading}
        headerControls={buildChartControls("total-blob-size")}
      />
      <TotalBlobUsageSizeChart
        {...CHART_PROPS}
        dataset={categorizedDatasets}
        isLoading={isCategorizedLoading}
        headerControls={buildChartControls("total-blob-usage-size")}
      />
    </MetricsSectionLayout>
  );
};

import type { MetricsGranularity, TimeFrame } from "@blobscan/zod";

import { transformToDatasets } from "~/components/TimeseriesCharts/helpers";
import { api } from "~/api-client";
import type { CategoriesParam, RollupsParam } from "~/schemas/filters";
import { toCommaSeparatedParam } from "~/schemas/utils";
import type { TimeseriesMetric } from "~/types";

const CURRENT_PERIOD_REFETCH_INTERVAL_MS = 5 * 60 * 1000;

export function useTimeseriesQuery(params: {
  metrics: [TimeseriesMetric, ...TimeseriesMetric[]];
  timeFrame?: TimeFrame;
  granularity?: MetricsGranularity;
  categories?: CategoriesParam;
  rollups?: RollupsParam;
  /** False to not send the query. */
  enabled?: boolean;
}) {
  const { metrics, timeFrame, granularity, categories, rollups, enabled } =
    params;
  const isGlobalTimeseries = !categories?.length && !rollups?.length;

  return api.stats.getTimeseries.useQuery(
    {
      metrics: toCommaSeparatedParam(metrics),
      categories: categories ? toCommaSeparatedParam(categories) : undefined,
      rollups: rollups ? toCommaSeparatedParam(rollups) : undefined,
      timeFrame,
      granularity,
      sort: "asc",
      includeCurrentPeriod: "true",
    },
    {
      enabled,
      // The current period changes about every 10 minutes. The refetch stops
      // while the tab is not visible.
      refetchInterval: CURRENT_PERIOD_REFETCH_INTERVAL_MS,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      select: ({ data }) => {
        const datasets = transformToDatasets(data);

        return isGlobalTimeseries ? datasets[0] : datasets;
      },
    }
  );
}

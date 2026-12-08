import {
  GLOBAL_MAIN_SERIES_COLOR,
  GLOBAL_SECONDARY_SERIES_COLOR,
} from "./colors";
import { createTimeseriesChart } from "./factories";

// The component keeps its name, the same as its metrics and its page. The
// tooltip has no total: an address can be a new sender and a new receiver.
export const TotalUniqueAddressesChart = createTimeseriesChart({
  baseProps: {
    description:
      "The number of addresses that sent and that received their first blob transaction in each period. A self-send does not make an address a receiver. An address can be in the two groups.",
    title: "New Senders and Receivers",
    yAxis: { type: "count" },
    legendPosition: "bottom",
    timeseries: [
      {
        name: "New Receivers",
        type: "bar",
        metric: "totalUniqueReceivers",
        color: GLOBAL_SECONDARY_SERIES_COLOR,
      },
      {
        name: "New Senders",
        type: "bar",
        metric: "totalUniqueSenders",
        color: GLOBAL_MAIN_SERIES_COLOR,
      },
    ],
    skeletonOpts: {
      chart: {
        variant: "bar",
      },
    },
  },
  requiredMetrics: ["totalUniqueReceivers", "totalUniqueSenders"],
  componentName: "TotalUniqueAddressesChart",
});

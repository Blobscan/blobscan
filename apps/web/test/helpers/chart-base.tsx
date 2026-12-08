import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";

import type { ChartBaseProps } from "~/components/Charts/ChartBase";
import type { TimeseriesChartComponent } from "~/components/TimeseriesCharts/factories";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

/** The props of the last render of FakeChartBase. */
export const chartBase = { props: undefined as ChartBaseProps | undefined };

/**
 * A ChartBase that keeps its props. ECharts does not draw in happy-dom, so a
 * test reads the props of the chart. Use it in a mock of
 * "~/components/Charts/ChartBase".
 */
export function FakeChartBase(props: ChartBaseProps) {
  chartBase.props = props;

  return null;
}

const TIMESTAMPS = [new Date("2026-11-01"), new Date("2026-11-02")];

/** A dataset of two daily periods with the given columns. */
export function dataset(
  id: TimeseriesDataset["id"],
  columns: Record<string, (string | number | null)[]>
): TimeseriesDataset {
  return {
    id,
    granularity: "day",
    source: { timestamp: TIMESTAMPS, ...columns },
  } as unknown as TimeseriesDataset;
}

type Columns = Record<string, unknown[]>;

/**
 * Renders a chart and gives the columns of each dataset that it draws, by
 * dataset id. "combined" is the sum of all the datasets.
 */
export function renderChartColumns(
  Chart: TimeseriesChartComponent,
  datasets: TimeseriesDataset | TimeseriesDataset[]
): Record<string, Columns> {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<Chart dataset={datasets} />));

  const drawn = chartBase.props?.dataset as
    | TimeseriesDataset
    | TimeseriesDataset[];

  act(() => root.unmount());

  return Object.fromEntries(
    (Array.isArray(drawn) ? drawn : [drawn]).map((d) => [
      d.id,
      d.source as unknown as Columns,
    ])
  );
}

import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import type { TimeseriesChartComponent } from "~/components/TimeseriesCharts/factories";

/**
 * A chart that shows its name and its header controls. ECharts does not
 * draw in happy-dom.
 */
export function fakeChart(name: string, yUnit?: string) {
  const Chart = ({ headerControls }: TimeseriesChartProps) => (
    <div>
      <span data-testid="chart">{name}</span>
      {headerControls}
    </div>
  );

  return Object.assign(Chart, {
    requiredMetrics: [],
    yUnit,
  }) as unknown as TimeseriesChartComponent;
}

// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import { FeeUnitChart } from "~/components/TimeseriesCharts/FeeUnitChart";
import type { TimeseriesChartComponent } from "~/components/TimeseriesCharts/factories";

// The charts show their name and their header controls. ECharts does not
// draw in happy-dom.
function fakeChart(name: string, yDisplayUnit?: string) {
  const Chart = ({
    headerControls,
    hideTitleUnit,
    displayUnit,
  }: TimeseriesChartProps) => (
    <div>
      <span
        data-testid="chart"
        data-hide-title-unit={hideTitleUnit}
        data-display-unit={displayUnit}
      >
        {name}
      </span>
      {headerControls}
    </div>
  );

  return Object.assign(Chart, {
    requiredMetrics: [],
    yDisplayUnit,
  }) as unknown as TimeseriesChartComponent;
}

const ETH_CHART = fakeChart("eth", "Gwei");
const USD_CHART = fakeChart("usd");

let unmount: (() => void) | undefined;

function renderChart(
  usdChart?: TimeseriesChartComponent,
  defaultUnit: "usd" | "eth" = "usd"
) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(
      <FeeUnitChart
        ethChart={ETH_CHART}
        usdChart={usdChart}
        defaultUnit={defaultUnit}
        headerControls={(unit) => <span data-testid="unit">{unit}</span>}
      />
    );
  });

  unmount = () => {
    act(() => root.unmount());
    container.remove();
  };

  return {
    chart: () => container.querySelector('[data-testid="chart"]')?.textContent,
    hidesTitleUnit: () =>
      container
        .querySelector('[data-testid="chart"]')
        ?.getAttribute("data-hide-title-unit") === "true",
    displayUnit: () =>
      container
        .querySelector('[data-testid="chart"]')
        ?.getAttribute("data-display-unit"),
    unit: () => container.querySelector('[data-testid="unit"]')?.textContent,
    /** Opens the unit dropdown and selects the option with the label. */
    selectUnit: async (label: string) => {
      await act(async () => {
        container
          .querySelector<HTMLButtonElement>(
            '[aria-label="Select the fee unit"]'
          )
          ?.click();
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      const option = [
        ...document.querySelectorAll<HTMLElement>('[role="option"]'),
      ].find((o) => o.textContent?.startsWith(label));

      await act(async () => {
        option?.click();
      });
    },
    select: () =>
      container.querySelector<HTMLButtonElement>(
        '[aria-label="Select the fee unit"]'
      ),
  };
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("FeeUnitChart", () => {
  describe("when the chart has a USD version", () => {
    it("should show the default unit and the unit dropdown", () => {
      const { chart, unit, select } = renderChart(USD_CHART);

      expect(chart()).toBe("usd");
      expect(unit()).toBe("usd");
      expect(select()?.textContent).toBe("USD");
    });

    it("should not show the unit after the title", () => {
      expect(renderChart(USD_CHART).hidesTitleUnit()).toBe(true);
    });

    it("should show the Ether chart in the Ether unit that the user selects", async () => {
      const { chart, unit, select, displayUnit, selectUnit } =
        renderChart(USD_CHART);

      await selectUnit("Gwei");

      expect(chart()).toBe("eth");
      expect(unit()).toBe("eth");
      expect(displayUnit()).toBe("Gwei");
      expect(select()?.textContent).toBe("Gwei");

      await selectUnit("wei");

      expect(chart()).toBe("eth");
      expect(displayUnit()).toBe("wei");

      await selectUnit("ETH");

      expect(displayUnit()).toBe("ether");
      expect(select()?.textContent).toBe("ETH");
    });

    it("should not show the unit after the title of the Ether chart", async () => {
      const { hidesTitleUnit, selectUnit } = renderChart(USD_CHART);

      await selectUnit("Gwei");

      expect(hidesTitleUnit()).toBe(true);
    });
  });

  describe("when the default unit is the Ether unit", () => {
    it("should show the Ether chart in its own unit", () => {
      const { chart, displayUnit, select } = renderChart(USD_CHART, "eth");

      expect(chart()).toBe("eth");
      expect(displayUnit()).toBe("Gwei");
      expect(select()?.textContent).toBe("Gwei");
    });
  });

  describe("when the chart has no USD version", () => {
    it("should show the Ether chart, which has its own unit dropdown", () => {
      const { chart, unit, select, displayUnit } = renderChart();

      expect(chart()).toBe("eth");
      expect(unit()).toBe("eth");
      expect(select()).toBeNull();
      // The chart selects its unit.
      expect(displayUnit()).toBeNull();
    });
  });
});

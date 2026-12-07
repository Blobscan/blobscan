// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import {
  FeeUnitChart,
  getFeeUnitOptions,
} from "~/components/TimeseriesCharts/FeeUnitChart";
import type { TimeseriesChartComponent } from "~/components/TimeseriesCharts/factories";

// The charts show their name and their header controls. ECharts does not
// draw in happy-dom.
function fakeChart(name: string, yUnit?: string) {
  const Chart = ({ headerControls, hideTitleUnit }: TimeseriesChartProps) => (
    <div>
      <span data-testid="chart" data-hide-title-unit={hideTitleUnit}>
        {name}
      </span>
      {headerControls}
    </div>
  );

  return Object.assign(Chart, {
    requiredMetrics: [],
    yUnit,
  }) as unknown as TimeseriesChartComponent;
}

const ETH_CHART = fakeChart("eth", "Gwei");
const USD_CHART = fakeChart("usd", "USD");

let unmount: (() => void) | undefined;

function renderChart(usdChart?: TimeseriesChartComponent) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(
      <FeeUnitChart
        ethChart={ETH_CHART}
        usdChart={usdChart}
        defaultUnit="usd"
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
    unit: () => container.querySelector('[data-testid="unit"]')?.textContent,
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
  describe("when the chart shows the unit dropdown", () => {
    it("should not show the unit after the title", () => {
      expect(renderChart(USD_CHART).hidesTitleUnit()).toBe(true);
    });
  });

  describe("when the chart has no unit dropdown", () => {
    it("should show the unit after the title", () => {
      expect(renderChart().hidesTitleUnit()).toBe(false);
    });
  });

  describe("when the chart has a USD version", () => {
    it("should show the default unit and the unit dropdown", () => {
      const { chart, unit, select } = renderChart(USD_CHART);

      expect(chart()).toBe("usd");
      expect(unit()).toBe("usd");
      expect(select()?.textContent).toBe("USD");
    });

    it("should show the Ether chart when the user selects the Ether unit", async () => {
      const { chart, unit, select } = renderChart(USD_CHART);

      await act(async () => {
        select()?.click();
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      const option = [
        ...document.querySelectorAll<HTMLElement>('[role="option"]'),
      ].find((o) => o.textContent?.startsWith("Gwei"));

      await act(async () => {
        option?.click();
      });

      expect(chart()).toBe("eth");
      expect(unit()).toBe("eth");
      expect(select()?.textContent).toBe("Gwei");
    });
  });

  describe("when the chart has no USD version", () => {
    it("should show the Ether chart with no dropdown", () => {
      const { chart, unit, select } = renderChart();

      expect(chart()).toBe("eth");
      expect(unit()).toBe("eth");
      expect(select()).toBeNull();
    });
  });
});

describe("getFeeUnitOptions", () => {
  describe("when the Ether unit is a sub-unit", () => {
    it("should use it as the label and name it in the description", () => {
      expect(getFeeUnitOptions("Gwei")[1]).toEqual({
        value: "eth",
        label: "Gwei",
        description: "Ether, in Gwei",
      });
    });
  });

  describe("when the Ether unit is Ether", () => {
    it("should use Ether as the label and the description", () => {
      expect(getFeeUnitOptions("Ether")[1]).toEqual({
        value: "eth",
        label: "Ether",
        description: "Ether",
      });
    });
  });

  describe("when the Ether unit is not known", () => {
    it("should use ETH as the label", () => {
      expect(getFeeUnitOptions()[1]).toEqual({
        value: "eth",
        label: "ETH",
        description: "Ether",
      });
    });
  });
});

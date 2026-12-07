// @vitest-environment happy-dom
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BlobUsageSizeDistributionChart } from "~/components/TimeseriesCharts/BlobUsageSizeDistributionChart";

// ECharts does not draw in happy-dom. Each mocked chart shows its name and
// its header controls.
vi.mock("~/components/TimeseriesCharts/factories", () => ({
  createTimeseriesChart: ({ componentName }: { componentName: string }) =>
    Object.assign(
      ({ headerControls }: { headerControls?: ReactNode }) => (
        <div>
          <span data-testid="chart">{componentName}</span>
          {headerControls}
        </div>
      ),
      { requiredMetrics: [] }
    ),
}));

let unmount: (() => void) | undefined;

function renderChart() {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(<BlobUsageSizeDistributionChart />);
  });

  unmount = () => {
    act(() => root.unmount());
    container.remove();
  };

  return container;
}

function modeButton(container: HTMLElement) {
  return container.querySelector<HTMLButtonElement>(
    'button[aria-label="Select the distribution mode"]'
  );
}

function chartName(container: HTMLElement) {
  return container.querySelector('[data-testid="chart"]')?.textContent;
}

async function open(button: HTMLButtonElement | null) {
  await act(async () => {
    button?.dispatchEvent(
      new MouseEvent("mousedown", { bubbles: true, button: 0 })
    );
    button?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function getOptions() {
  return [...document.querySelectorAll<HTMLElement>('[role="option"]')];
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("BlobUsageSizeDistributionChart", () => {
  describe("when the chart opens", () => {
    it("should show the shares of the ranges", () => {
      const container = renderChart();

      expect(modeButton(container)?.textContent).toBe("Share");
      expect(chartName(container)).toBe("BlobUsageSizeShareChart");
    });
  });

  describe("when the mode menu opens", () => {
    it("should show the share and the blobs modes", async () => {
      const container = renderChart();

      await open(modeButton(container));

      expect(getOptions().map((o) => o.textContent)).toEqual([
        "SharePercent of blobs per range",
        "BlobsNumber of blobs per range",
      ]);
    });
  });

  describe("when the blobs mode is selected", () => {
    it("should show the number of blobs of each range", async () => {
      const container = renderChart();

      await open(modeButton(container));
      await act(async () => {
        getOptions()[1]?.click();
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(modeButton(container)?.textContent).toBe("Blobs");
      expect(chartName(container)).toBe("BlobUsageSizeCountChart");
    });
  });
});

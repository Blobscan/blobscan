// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FeesByRollupChart } from "~/components/Tabs/StatsTabs/FeesByRollupChart";
import type { FeesByRollupChartProps } from "~/components/Tabs/StatsTabs/FeesByRollupChart";

// The fake charts show their name (see fakeChart).
vi.mock("~/components/TimeseriesCharts/TotalFeesChart", async () => {
  const { fakeChart } = await import("../helpers/fake-chart");

  return {
    TotalFeesChart: fakeChart("total-eth"),
    TotalFeesUsdChart: fakeChart("total-usd"),
  };
});
vi.mock("~/components/TimeseriesCharts/ExecutionFeesChart", async () => {
  const { fakeChart } = await import("../helpers/fake-chart");

  return {
    ExecutionFeesChart: fakeChart("execution-eth"),
    ExecutionFeesUsdChart: fakeChart("execution-usd"),
  };
});
vi.mock("~/components/TimeseriesCharts/BlobBaseFeesChart", async () => {
  const { fakeChart } = await import("../helpers/fake-chart");

  return { BlobBaseFeesChart: fakeChart("blob-eth") };
});
vi.mock("~/components/TimeseriesCharts/BlobBaseFeesUsdChart", async () => {
  const { fakeChart } = await import("../helpers/fake-chart");

  return { BlobBaseFeesUsdChart: fakeChart("blob-usd") };
});

vi.mock("~/components/TimeseriesCharts/BlobFeeSavingsCharts", async () => {
  const { fakeChart } = await import("../helpers/fake-chart");

  return {
    WastedBlobFeesChart: fakeChart("wasted-eth"),
    WastedBlobFeesUsdChart: fakeChart("wasted-usd"),
  };
});

let unmount: (() => void) | undefined;

function renderChart(props: FeesByRollupChartProps) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => root.render(<FeesByRollupChart {...props} />));

  unmount = () => {
    act(() => root.unmount());
    container.remove();
  };

  return container;
}

function shownChart(container: HTMLElement) {
  return container.querySelector('[data-testid="chart"]')?.textContent;
}

async function selectFee(container: HTMLElement, label: string) {
  const button = container.querySelector<HTMLButtonElement>(
    'button[aria-label="Select the fee"]'
  );

  await act(async () => {
    button?.dispatchEvent(
      new MouseEvent("mousedown", { bubbles: true, button: 0 })
    );
    button?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  const option = [
    ...document.querySelectorAll<HTMLElement>('[role="option"]'),
  ].find((o) => o.textContent?.startsWith(label));

  await act(async () => {
    option?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("FeesByRollupChart", () => {
  describe("when the network has an ETH price", () => {
    it("should show the total fees in USD", () => {
      expect(shownChart(renderChart({ hasEthPrice: true }))).toBe("total-usd");
    });
  });

  describe("when the network has no ETH price", () => {
    it("should show the total fees in ether", () => {
      expect(shownChart(renderChart({ hasEthPrice: false }))).toBe("total-eth");
    });
  });

  describe("when the user opens the fee selector", () => {
    it("should not give the tx fees saved, which are not a fee", async () => {
      const container = renderChart({ hasEthPrice: true });

      await selectFee(container, "Total");

      const button = container.querySelector<HTMLButtonElement>(
        'button[aria-label="Select the fee"]'
      );

      await act(async () => {
        button?.click();
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      const labels = [
        ...document.querySelectorAll<HTMLElement>('[role="option"]'),
      ].map((o) => o.textContent);

      expect(labels.length).toBeGreaterThan(0);
      expect(labels.some((label) => label?.startsWith("Saved"))).toBe(false);
    });
  });

  describe("when the user selects a fee", () => {
    it("should show the chart of that fee", async () => {
      const container = renderChart({ hasEthPrice: true });

      await selectFee(container, "Execution");
      expect(shownChart(container)).toBe("execution-usd");

      await selectFee(container, "Blob");
      expect(shownChart(container)).toBe("blob-usd");
    });

    it("should show the blob fees of unused blob space by rollup", async () => {
      const container = renderChart({ hasEthPrice: true });

      await selectFee(container, "Wasted");
      expect(shownChart(container)).toBe("wasted-usd");
    });
  });
});

// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import {
  BlobsChart,
  getBlobMetricQuery,
  useBlobMetric,
} from "~/components/Tabs/StatsTabs/BlobsChart";
import type { StatsVariant } from "~/components/Tabs/StatsTabs/types";
import { renderInDocument } from "../helpers/render";
import {
  getOptions,
  openOptions,
  selectOption,
} from "../helpers/select-options";

type Schema = { parse: (query: unknown) => unknown };

const { url } = vi.hoisted(() => ({
  url: {
    query: {} as Record<string, string>,
    updateState: vi.fn(),
  },
}));

// The fake charts show their name (see fakeChart).
vi.mock("~/components/TimeseriesCharts/TotalBlobsChart", async () => {
  const { fakeChart } = await import("../helpers/fake-chart");

  return { TotalBlobsChart: fakeChart("blobs") };
});
vi.mock("~/components/TimeseriesCharts/TotalBlobSizeChart", async () => {
  const { fakeChart } = await import("../helpers/fake-chart");

  return { TotalBlobSizeChart: fakeChart("size") };
});
// The state is the query of the URL, read with the schema of the chart.
vi.mock("~/hooks/useUrlState", () => ({
  useUrlState: (schema: Schema) => ({
    state: schema.parse(url.query),
    updateState: url.updateState,
    isReady: true,
  }),
}));

/** The Blobs chart with the metric state of a stats section. */
function Section({ variant }: { variant: StatsVariant }) {
  const { metric, setMetric } = useBlobMetric(variant);

  return (
    <BlobsChart
      {...({} as TimeseriesChartProps)}
      metric={metric}
      onMetricChange={setMetric}
    />
  );
}

let unmount: (() => void) | undefined;

function renderSection(variant: StatsVariant) {
  const rendered = renderInDocument(<Section variant={variant} />);

  unmount = rendered.unmount;

  return rendered.container;
}

function shownChart(container: HTMLElement) {
  return container.querySelector('[data-testid="chart"]')?.textContent;
}

function selector(container: HTMLElement) {
  return container.querySelector<HTMLButtonElement>(
    'button[aria-label="Select the chart metric"]'
  );
}

async function selectMetric(container: HTMLElement, label: string) {
  await openOptions(selector(container));
  await selectOption(
    getOptions().find((o) => o.textContent?.startsWith(label))
  );
}

beforeEach(() => {
  url.query = {};
  url.updateState.mockClear();
});

afterEach(() => {
  unmount?.();
  unmount = undefined;
  vi.unstubAllGlobals();
});

describe("BlobsChart", () => {
  describe("when the user opens the metric selector", () => {
    it("should show the blobs and the size", async () => {
      await openOptions(selector(renderSection("detail")));

      expect(getOptions().map((o) => o.textContent)).toEqual([
        "BlobsNumber of blobs",
        "SizeBytes, with padding",
      ]);
    });
  });

  describe("when the URL of a detail page has no metric", () => {
    it("should show the blobs", () => {
      const container = renderSection("detail");

      expect(shownChart(container)).toBe("blobs");
      expect(selector(container)?.textContent).toBe("Blobs");
    });
  });

  describe("when the URL of a detail page has the size metric", () => {
    it("should show the size", () => {
      url.query = { metric: "size" };

      const container = renderSection("detail");

      expect(shownChart(container)).toBe("size");
      expect(selector(container)?.textContent).toBe("Size");
    });
  });

  // An old link can have the metric of the unique blobs.
  describe("when the URL of a detail page has the removed unique metric", () => {
    it("should show the blobs", () => {
      url.query = { metric: "unique" };

      expect(shownChart(renderSection("detail"))).toBe("blobs");
    });
  });

  describe("when the URL of a detail page has an unknown metric", () => {
    it("should show the blobs", () => {
      url.query = { metric: "gas" };

      expect(shownChart(renderSection("detail"))).toBe("blobs");
    });
  });

  describe("when the user selects the size on a detail page", () => {
    it("should put the size metric in the URL", async () => {
      await selectMetric(renderSection("detail"), "Size");

      expect(url.updateState).toHaveBeenCalledWith({ metric: "size" });
    });
  });

  describe("when the user selects the blobs on a detail page", () => {
    it("should remove the metric from the URL", async () => {
      url.query = { metric: "size" };

      await selectMetric(renderSection("detail"), "Blobs");

      expect(url.updateState).toHaveBeenCalledWith({ metric: undefined });
    });
  });

  describe("when the user selects the size on the overview", () => {
    it("should show the size and not change the URL", async () => {
      const container = renderSection("overview");

      await selectMetric(container, "Size");

      expect(shownChart(container)).toBe("size");
      expect(url.updateState).not.toHaveBeenCalled();
    });
  });

  describe("when the overview links to the detail page", () => {
    it("should give the size metric to the link", () => {
      expect(getBlobMetricQuery("size")).toEqual({ metric: "size" });
    });

    it("should give no metric to the link for the blobs", () => {
      expect(getBlobMetricQuery("blobs")).toEqual({ metric: undefined });
    });
  });
});

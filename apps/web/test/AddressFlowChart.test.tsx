// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AddressFlowChart } from "~/components/TimeseriesCharts/AddressFlowChart";
import type { AddressFlowChartProps } from "~/components/TimeseriesCharts/AddressFlowChart";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import { chartBase, dataset } from "./helpers/chart-base";

vi.mock("~/components/Charts/ChartBase", async () => ({
  ChartBase: (await import("./helpers/chart-base")).FakeChartBase,
}));
vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light" }),
}));

type Series = { name: string; type: string; stack?: string };

/** Renders the chart and gives the series and the columns that it draws. */
function renderChart(props: AddressFlowChartProps) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<AddressFlowChart {...props} />));

  const drawn = chartBase.props;

  act(() => root.unmount());

  return {
    title: drawn?.title,
    series: (drawn?.series ?? []) as Series[],
    columns: (drawn?.dataset as TimeseriesDataset).source as unknown as Record<
      string,
      unknown[]
    >,
    tooltipOpts: drawn?.tooltipOpts,
  };
}

// Two daily periods. The second period is the current one: it has no
// churned value.
const ADDRESSES = dataset("global", {
  totalActiveAddresses: [10, 12],
  totalNewAddresses: [4, 3],
  totalChurnedAddresses: [6, null],
});

function series(all: Series[], name: string) {
  return all.find((s) => s.name === name);
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  chartBase.props = undefined;
});

describe("AddressFlowChart", () => {
  describe("when a period has active and new addresses", () => {
    it("should show the returning addresses as the active ones that are not new", () => {
      const { columns } = renderChart({
        role: "addresses",
        dataset: ADDRESSES,
      });

      expect(columns.returningAddresses).toEqual([6, 9]);
    });

    it("should stack the new and the returning addresses in bars", () => {
      const { series: all } = renderChart({
        role: "addresses",
        dataset: ADDRESSES,
      });
      const newAddresses = series(all, "New Addresses");
      const returning = series(all, "Returning Addresses");

      expect(newAddresses).toMatchObject({ type: "bar" });
      expect(returning).toMatchObject({ type: "bar" });
      expect(newAddresses?.stack).toBeDefined();
      expect(returning?.stack).toBe(newAddresses?.stack);
    });
  });

  describe("when a period has churned addresses", () => {
    it("should show them in a bar under the axis", () => {
      const { series: all, columns } = renderChart({
        role: "addresses",
        dataset: ADDRESSES,
      });

      expect(series(all, "Churned Addresses")).toMatchObject({ type: "bar" });
      expect(columns.churnedAddressesFlow?.[0]).toBe(-6);
    });

    it("should show the positive count in the tooltip", () => {
      const { tooltipOpts } = renderChart({
        role: "addresses",
        dataset: ADDRESSES,
      });

      expect(tooltipOpts?.valueColumns).toEqual({
        churnedAddressesFlow: "totalChurnedAddresses",
      });
    });

    it("should show the net growth in a line: the new minus the churned addresses", () => {
      const { series: all, columns } = renderChart({
        role: "addresses",
        dataset: ADDRESSES,
      });

      expect(series(all, "Net Growth")).toMatchObject({ type: "line" });
      expect(columns.netAddressGrowth?.[0]).toBe(-2);
    });
  });

  describe("when a period has no churned value, as the current period", () => {
    it("should show no churned bar and no net growth for that period", () => {
      const { columns } = renderChart({
        role: "addresses",
        dataset: ADDRESSES,
      });

      expect(columns.churnedAddressesFlow?.[1]).toBeNull();
      expect(columns.netAddressGrowth?.[1]).toBeNull();
    });
  });

  describe("when the periods are hours", () => {
    it("should show only the new and the returning addresses", () => {
      const { series: all } = renderChart({
        role: "addresses",
        dataset: { ...ADDRESSES, granularity: "hour" },
      });

      expect(all.map((s) => s.name).sort()).toEqual([
        "New Addresses",
        "Returning Addresses",
      ]);
    });
  });

  describe("when the role is the senders", () => {
    it("should show the flow of the senders with the same title", () => {
      const {
        title,
        series: all,
        columns,
      } = renderChart({
        role: "senders",
        dataset: dataset("global", {
          totalActiveSenders: [8, 9],
          totalUniqueSenders: [3, 1],
          totalChurnedSenders: [2, null],
        }),
      });

      expect(title).toBe("Address Flow");
      expect(all.map((s) => s.name).sort()).toEqual([
        "Churned Senders",
        "Net Growth",
        "New Senders",
        "Returning Senders",
      ]);
      expect(columns.returningSenders).toEqual([5, 8]);
      expect(columns.netSenderGrowth?.[0]).toBe(1);
    });
  });
});

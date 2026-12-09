// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SectionChart } from "~/components/Tabs/AddressTabs/AddressAnalyticsTab/SectionChart";
import type { ChartSpec } from "~/components/Tabs/AddressTabs/AddressAnalyticsTab/helpers/charts";

type UnitSelectProps = {
  options: readonly { value: string }[];
  value: string;
  onChange: (value: string) => void;
};

type ChartProps = {
  axes: { y: { unitType?: string; displayUnit?: string } };
  hideTitleUnit?: boolean;
  headerControls?: unknown;
};

const { shown } = vi.hoisted(() => ({
  shown: {
    chart: undefined as ChartProps | undefined,
    unitSelect: undefined as UnitSelectProps | undefined,
  },
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light" }),
}));

// ECharts does not draw in happy-dom. The test reads the props that the
// section chart gives to the chart and to the unit dropdown.
vi.mock("~/components/Charts/ChartBase", () => ({
  ChartBase: (props: ChartProps & { headerControls?: React.ReactNode }) => {
    shown.chart = props;

    return <div>{props.headerControls}</div>;
  },
}));

vi.mock("~/components/Selects", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  ChartMetricSelect: (props: UnitSelectProps) => {
    shown.unitSelect = props;

    return null;
  },
}));

const series = () => [];

const FEE_CHART = {
  title: "Blob Fees",
  description: "",
  yAxis: { type: "count" },
  series,
  byFeeUnit: (unit: string) => ({
    yAxis:
      unit === "usd"
        ? { type: "value", unitType: "fiat", unit: "usd" }
        : { type: "value", unitType: "ether", unit: "wei", displayUnit: unit },
    series,
  }),
} as unknown as ChartSpec;

const COUNT_CHART = {
  title: "Blobs",
  description: "",
  yAxis: { type: "count" },
  series,
} as unknown as ChartSpec;

function render(chart: ChartSpec, showUsd: boolean) {
  const root = createRoot(document.createElement("div"));

  act(() =>
    root.render(
      <SectionChart chart={chart} roles={["sent"]} showUsd={showUsd} />
    )
  );
}

function unitOptions() {
  return shown.unitSelect?.options.map(({ value }) => value);
}

describe("SectionChart", () => {
  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    shown.chart = undefined;
    shown.unitSelect = undefined;
  });

  describe("when the chart is not a fee chart", () => {
    it("should not show the unit dropdown", () => {
      render(COUNT_CHART, true);

      expect(shown.unitSelect).toBeUndefined();
      expect(shown.chart?.hideTitleUnit).toBe(false);
    });
  });

  describe("when the chart is a fee chart and the network has an ETH price", () => {
    it("should show USD first in the unit dropdown of the chart", () => {
      render(FEE_CHART, true);

      expect(unitOptions()).toEqual(["usd", "ether", "Gwei", "wei"]);
      expect(shown.unitSelect?.value).toBe("usd");
      expect(shown.chart?.axes.y.unitType).toBe("fiat");
      expect(shown.chart?.hideTitleUnit).toBe(true);
    });

    it("should show the chart in the Ether unit that the user selects", () => {
      render(FEE_CHART, true);

      act(() => shown.unitSelect?.onChange("ether"));

      expect(shown.unitSelect?.value).toBe("ether");
      expect(shown.chart?.axes.y).toMatchObject({
        unitType: "ether",
        displayUnit: "ether",
      });
    });
  });

  describe("when the chart is a fee chart and the network has no ETH price", () => {
    it("should show only the Ether units, with Gwei selected", () => {
      render(FEE_CHART, false);

      expect(unitOptions()).toEqual(["ether", "Gwei", "wei"]);
      expect(shown.unitSelect?.value).toBe("Gwei");
      expect(shown.chart?.axes.y.displayUnit).toBe("Gwei");
    });
  });
});

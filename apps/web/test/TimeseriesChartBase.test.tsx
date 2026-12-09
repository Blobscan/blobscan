// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Axis, ChartBaseProps } from "~/components/Charts/ChartBase";
import { TimeseriesChartBase } from "~/components/Charts/TimeseriesChartBase";
import type { TimeseriesChartBaseProps } from "~/components/Charts/TimeseriesChartBase";
import { chartBase, dataset } from "./helpers/chart-base";

type UnitSelectProps = { value: string; onChange: (unit: string) => void };

const { unitSelect } = vi.hoisted(() => ({
  unitSelect: { props: undefined as UnitSelectProps | undefined },
}));

// The fake ChartBase keeps its props and shows the header controls, which
// have the unit selector.
vi.mock("~/components/Charts/ChartBase", async () => {
  const { FakeChartBase } = await import("./helpers/chart-base");

  return {
    ChartBase: (props: ChartBaseProps) => (
      <>
        <FakeChartBase {...props} />
        {props.headerControls}
      </>
    ),
  };
});
vi.mock("~/components/Selects/EtherUnitSelect", () => ({
  EtherUnitSelect: (props: UnitSelectProps) => {
    unitSelect.props = props;

    return null;
  },
}));
vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light" }),
}));

const GWEI_AXIS: Axis = {
  type: "average",
  unitType: "ether",
  unit: "wei",
  displayUnit: "Gwei",
};

function renderChart(props: Partial<TimeseriesChartBaseProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() =>
    root.render(
      <TimeseriesChartBase
        title="Blob Gas Price"
        yAxis={GWEI_AXIS}
        timeseries={[{ type: "line", metric: "avgBlobGasPrice" }]}
        dataset={dataset("global", { avgBlobGasPrice: [1, 2] })}
        {...props}
      />
    )
  );
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  chartBase.props = undefined;
  unitSelect.props = undefined;
});

describe("TimeseriesChartBase", () => {
  describe("when the values of the chart are amounts in wei", () => {
    it("should show a unit selector with the unit of the chart selected", () => {
      renderChart();

      expect(unitSelect.props?.value).toBe("Gwei");
      expect(chartBase.props?.axes.y).toMatchObject({ displayUnit: "Gwei" });
    });

    it("should not show the unit after the title", () => {
      renderChart();

      expect(chartBase.props?.hideTitleUnit).toBe(true);
    });

    it("should show the values in the unit that the user selects", () => {
      renderChart();
      act(() => unitSelect.props?.onChange("ether"));

      expect(unitSelect.props?.value).toBe("ether");
      expect(chartBase.props?.axes.y).toMatchObject({
        unit: "wei",
        displayUnit: "ether",
      });
    });

    it("should show the values of a right axis in wei in the same unit", () => {
      renderChart({ y2Axis: { ...GWEI_AXIS, type: "average" } });
      act(() => unitSelect.props?.onChange("wei"));

      expect(chartBase.props?.axes.y2).toMatchObject({ displayUnit: "wei" });
    });
  });

  describe("when the parent of the chart selects the unit", () => {
    it("should show the values in that unit, with no unit selector", () => {
      renderChart({ displayUnit: "wei" });

      expect(unitSelect.props).toBeUndefined();
      expect(chartBase.props?.axes.y).toMatchObject({ displayUnit: "wei" });
    });
  });

  describe("when the values of the chart are not amounts in wei", () => {
    it("should show no unit selector", () => {
      renderChart({ yAxis: { type: "count" } });

      expect(unitSelect.props).toBeUndefined();
      expect(chartBase.props?.hideTitleUnit).toBeFalsy();
    });
  });

  describe("when the chart shows the target of the blobs in a block", () => {
    const TARGET_PROPS: Partial<TimeseriesChartBaseProps> = {
      yAxis: { type: "average" },
      timeseries: [{ type: "line", metric: "targetBlobsPerBlock" }],
      // 10 blocks with a target of 6 blobs, with 100 blob gas for each blob.
      dataset: dataset("global", {
        totalBlobGasTarget: [6000, null],
        totalChainBlocks: [10, 10],
      }),
    };

    function targetColumn() {
      const drawn = chartBase.props?.dataset as unknown as {
        source: Record<string, unknown[]>;
      };

      return drawn.source.targetBlobsPerBlock;
    }

    it("should change the blob gas target to blobs with the blob gas of the chain", () => {
      renderChart({ ...TARGET_PROPS, gasPerBlob: BigInt(100) });

      expect(targetColumn()).toEqual([6, null]);
    });

    it("should show no target when the blob gas of a blob is not known", () => {
      renderChart(TARGET_PROPS);

      expect(targetColumn()).toEqual([null, null]);
    });
  });
});

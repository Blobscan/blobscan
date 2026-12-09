// @vitest-environment happy-dom
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AddressAnalyticsTab } from "~/components/Tabs/AddressTabs/AddressAnalyticsTab";

type Option = { value: string };

type SelectorProps = {
  selected: Option;
  onChange: (option: Option) => void;
  granularities?: readonly string[];
  disabled?: boolean;
};

type TimeseriesInput = { timeFrame: string; granularity: string };

const { shown, router } = vi.hoisted(() => ({
  shown: {
    timeFrame: undefined as SelectorProps | undefined,
    granularity: undefined as SelectorProps | undefined,
    // The inputs of the timeseries queries of the last render: the query of
    // the cards, then the query of the charts.
    timeseriesInputs: [] as TimeseriesInput[],
  },
  router: {
    isReady: true,
    pathname: "/address/[address]",
    query: {} as Record<string, string>,
    push: vi.fn().mockResolvedValue(true),
    replace: vi.fn().mockResolvedValue(true),
  },
}));

vi.mock("next/compat/router", () => ({ useRouter: () => router }));

vi.mock("~/hooks/useIsMainnet", () => ({ useIsMainnet: () => false }));

vi.mock("~/api-client", () => ({
  api: {
    address: {
      getOverall: { useQuery: () => ({ data: undefined, isLoading: true }) },
      getTimeseries: {
        useQuery: (input: TimeseriesInput) => {
          shown.timeseriesInputs.push(input);

          return { data: undefined, isLoading: true };
        },
      },
    },
  },
}));

// The test reads the props that the tab gives to the two selectors.
vi.mock("~/components/Selectors", () => ({
  getTimeFrameOption: (value: string) => ({ value }),
  getGranularityOption: (value: string) => ({ value }),
  TimeFrameSelector: (props: SelectorProps) => {
    shown.timeFrame = props;

    return null;
  },
  GranularitySelector: (props: SelectorProps) => {
    shown.granularity = props;

    return null;
  },
}));

// The sections draw charts, which ECharts does not draw in happy-dom. The
// test shows only the controls that the tab gives to the sections.
vi.mock("~/components/Tabs/SectionTabs", () => ({
  SectionTabs: ({
    sectionProps,
  }: {
    sectionProps: { timeControls: ReactNode };
  }) => <div>{sectionProps.timeControls}</div>,
}));

function render(query: Record<string, string> = {}) {
  router.query = { address: "0x1", ...query };
  shown.timeseriesInputs = [];

  const root = createRoot(document.createElement("div"));

  act(() => root.render(<AddressAnalyticsTab address="0x1" />));
  // Keep only the inputs of the last render.
  shown.timeseriesInputs = shown.timeseriesInputs.slice(-2);
}

function lastUrlQuery() {
  return router.push.mock.lastCall?.[0].query as Record<string, string>;
}

describe("AddressAnalyticsTab", () => {
  beforeEach(() => {
    shown.timeFrame = undefined;
    shown.granularity = undefined;
    router.push.mockClear();
  });

  describe("when the URL has no time frame and no granularity", () => {
    it("should select one year and weeks", () => {
      render();

      expect(shown.timeFrame?.selected.value).toBe("365d");
      expect(shown.granularity?.selected.value).toBe("week");
    });

    it("should allow only weeks and months", () => {
      render();

      expect(shown.granularity?.granularities).toEqual(["week", "month"]);
    });

    it("should get days for the cards and weeks for the charts", () => {
      render();

      expect(shown.timeseriesInputs.map((i) => i.granularity)).toEqual([
        "day",
        "week",
      ]);
    });
  });

  describe("when the time frame allows the granularity of the URL", () => {
    it("should select that granularity", () => {
      render({ timeFrame: "365d", granularity: "month" });

      expect(shown.granularity?.selected.value).toBe("month");
      expect(shown.timeseriesInputs[1]).toMatchObject({
        timeFrame: "365d",
        granularity: "month",
      });
    });
  });

  describe("when the time frame is all the time", () => {
    it("should allow only weeks, months and years", () => {
      render({ timeFrame: "All" });

      expect(shown.granularity?.granularities).toEqual([
        "week",
        "month",
        "year",
      ]);
    });
  });

  describe("when the time frame does not allow the granularity of the URL", () => {
    it("should select the default granularity of the time frame", () => {
      render({ timeFrame: "All", granularity: "day" });

      expect(shown.granularity?.selected.value).toBe("week");
      expect(shown.timeseriesInputs[1]?.granularity).toBe("week");
    });
  });

  describe("when the time frame allows one granularity", () => {
    it("should disable the granularity selector", () => {
      render({ timeFrame: "1d" });

      expect(shown.granularity?.granularities).toEqual(["hour"]);
      expect(shown.granularity?.disabled).toBe(true);
    });
  });

  describe("when the user selects a granularity", () => {
    it("should write it to the URL", () => {
      render();

      act(() => shown.granularity?.onChange({ value: "month" }));

      expect(lastUrlQuery().granularity).toBe("month");
    });

    it("should not write the default granularity to the URL", () => {
      render({ granularity: "month" });

      act(() => shown.granularity?.onChange({ value: "week" }));

      expect(lastUrlQuery()).not.toHaveProperty("granularity");
    });
  });

  describe("when the user selects a time frame", () => {
    it("should keep the granularity that the new time frame allows", () => {
      render({ granularity: "month" });

      act(() => shown.timeFrame?.onChange({ value: "All" }));

      expect(lastUrlQuery()).toMatchObject({
        timeFrame: "All",
        granularity: "month",
      });
    });

    it("should use the default granularity of the new time frame when the URL has no granularity", () => {
      render();

      act(() => shown.timeFrame?.onChange({ value: "30d" }));

      expect(lastUrlQuery().timeFrame).toBe("30d");
      expect(lastUrlQuery()).not.toHaveProperty("granularity");
    });

    it("should remove the granularity that the new time frame does not allow", () => {
      render({ timeFrame: "All", granularity: "year" });

      act(() => shown.timeFrame?.onChange({ value: "30d" }));

      expect(lastUrlQuery().timeFrame).toBe("30d");
      expect(lastUrlQuery()).not.toHaveProperty("granularity");
    });
  });
});

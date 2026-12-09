// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";
import Stats from "~/pages/stats/index";
import type { OverallStats } from "~/types";

const { shown, overall } = vi.hoisted(() => ({
  shown: { tabs: undefined as StatsSectionProps | undefined },
  overall: { stats: undefined as unknown },
}));

// The test reads the props that the overview gives to the tabs.
vi.mock("~/components/Tabs/StatsTabs", () => ({
  StatsTabs: (props: StatsSectionProps) => {
    shown.tabs = props;

    return null;
  },
}));
vi.mock("~/api-client", () => ({
  api: {
    stats: {
      getOverall: {
        useQuery: (
          _input: unknown,
          { select }: { select: (res: { data: unknown }) => unknown }
        ) => ({
          data:
            overall.stats === undefined
              ? undefined
              : select({ data: overall.stats }),
          error: null,
        }),
      },
    },
  },
}));
vi.mock("~/hooks/useTimeseriesQuery", () => ({
  useTimeseriesQuery: () => ({ data: undefined, isLoading: true, error: null }),
}));
vi.mock("~/hooks/useIsMainnet", () => ({ useIsMainnet: () => true }));
vi.mock("~/hooks/useBlobParams", () => ({
  useBlobParams: () => ({ gasPerBlob: BigInt(131072) }),
}));
const { FORKS } = vi.hoisted(() => ({
  FORKS: [
    { forkName: "bpo1", activationDate: new Date("2025-12-09T00:00:00Z") },
  ],
}));

vi.mock("~/hooks/useChain", () => ({
  useChain: () => ({
    forks: FORKS,
  }),
}));
vi.mock("~/components/SeoMetaTags", () => ({ SeoMetaTags: () => null }));

function renderMetrics(stats: OverallStats[] | undefined) {
  overall.stats = stats;

  const root = createRoot(document.createElement("div"));

  act(() => root.render(<Stats />));

  return shown.tabs?.metrics;
}

beforeEach(() => {
  shown.tabs = undefined;
});

describe("Stats", () => {
  describe("when the chain has forks", () => {
    it("should give the fork activations to the tabs", () => {
      renderMetrics(undefined);

      expect(shown.tabs?.markers).toEqual([
        { label: "BPO1", date: new Date("2025-12-09T00:00:00Z") },
      ]);
    });
  });

  describe("when the chain has forks", () => {
    it("should give the forks to the tabs, for the blob limits", () => {
      renderMetrics(undefined);

      expect(shown.tabs?.forks).toBe(FORKS);
    });
  });

  describe("when the overall stats have a global row", () => {
    it("should give the metrics of the global row to the tabs", () => {
      const stats = [
        {
          dimension: { type: "rollup", name: "base" },
          metrics: { totalBlobs: 5 },
        },
        { dimension: { type: "global" }, metrics: { totalBlobs: 100 } },
      ] as unknown as OverallStats[];

      expect(renderMetrics(stats)?.totalBlobs).toBe(100);
    });
  });

  describe("when the overall stats are not loaded", () => {
    it("should give no metrics to the tabs", () => {
      expect(renderMetrics(undefined)).toBeUndefined();
    });
  });

  describe("when the page renders", () => {
    it("should show the Stats title", () => {
      const container = document.createElement("div");
      const root = createRoot(container);

      act(() => root.render(<Stats />));

      // The tabs are mocked, so the title is the only text of the page.
      expect(container.textContent).toBe("Stats");

      act(() => root.unmount());
    });
  });
});

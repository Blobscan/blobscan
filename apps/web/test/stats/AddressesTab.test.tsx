// @vitest-environment happy-dom
import { Fragment } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { AddressesTab } from "~/components/Tabs/StatsTabs/AddressesTab";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

type RoleOption = { value: string; label: string };

type RoleChartProps = { role: string; headerControls?: ReactNode };

type Part = { label: string; value: number };

type RangeBarProps = {
  value: number;
  unit?: string;
  range: { min: { value: number; detail?: string }; max: { value: number } };
};

type RoleSelectProps = {
  options: RoleOption[];
  value: string;
  onChange: (role: string) => void;
};

const { shown, router, activityQuery, dailyQuery } = vi.hoisted(() => ({
  shown: {
    cards: [] as MetricCardProps[],
    roleSelect: undefined as RoleSelectProps | undefined,
    flowRole: undefined as string | undefined,
    totalRole: undefined as string | undefined,
    // The datasets of the Active Senders chart.
    senderDatasets: undefined as TimeseriesDataset[] | undefined,
    // The parts of the last distribution bar that a card shows.
    parts: undefined as Part[] | undefined,
    // The parts of all the distribution bars, in the order of the cards.
    distributions: [] as Part[][],
    // The range bars that the cards show, in the order of the cards.
    rangeBars: [] as RangeBarProps[],
  },
  router: {
    isReady: true,
    pathname: "/stats/[name]",
    query: {} as Record<string, string>,
    push: vi.fn().mockResolvedValue(true),
    replace: vi.fn().mockResolvedValue(true),
  },
  dailyQuery: {
    input: undefined as
      | { timeFrame?: string; granularity?: string; enabled?: boolean }
      | undefined,
    data: undefined as unknown,
  },
  activityQuery: {
    // The input of the query of the cards of the time frame.
    input: undefined as { timeFrame: string } | undefined,
    // The time frame of the recent query, when it is enabled.
    recentTimeFrame: undefined as string | undefined,
    calls: 0,
    data: undefined as unknown,
    recentData: undefined as unknown,
    isError: false,
  },
}));

vi.mock("next/compat/router", () => ({ useRouter: () => router }));

// The test reads the props that the tab gives to each card, to the role
// selector and to the charts. The charts with a role show their header
// controls, which have the role selector. ECharts does not draw in happy-dom.
// The layout shows the bars of the cards, and the test reads their props.
vi.mock("~/components/Layouts/MetricsSectionLayout", () => ({
  MetricsSectionLayout: ({
    cards,
    controls,
    children,
  }: {
    cards: MetricCardProps[];
    controls?: ReactNode;
    children: ReactNode;
  }) => {
    shown.cards = cards;
    // The bars of the last render only.
    shown.rangeBars = [];
    shown.distributions = [];

    return (
      <>
        {controls}
        {cards.map((c) => (
          <Fragment key={String(c.name)}>{c.footer}</Fragment>
        ))}
        {children}
      </>
    );
  },
}));
vi.mock("~/components/Cards/MetricDistribution", () => ({
  MetricDistribution: ({ parts }: { parts: Part[] }) => {
    shown.parts = parts;
    shown.distributions.push(parts);

    return null;
  },
  MetricDistributionSkeleton: () => null,
}));
vi.mock("~/components/Cards/MetricRangeBar", () => ({
  MetricRangeBar: (props: RangeBarProps) => {
    shown.rangeBars.push(props);

    return null;
  },
}));
vi.mock("~/components/Selects", () => ({
  ChartMetricSelect: (props: RoleSelectProps) => {
    shown.roleSelect = props;

    return null;
  },
}));
vi.mock("~/components/TimeseriesCharts/ActiveAddressesChart", () => ({
  ActiveAddressesChart: () => null,
}));
vi.mock("~/components/TimeseriesCharts/ActiveRollupsChart", () => ({
  ActiveRollupsChart: () => null,
}));
vi.mock("~/components/TimeseriesCharts/ActiveSendersChart", () => ({
  ActiveSendersChart: Object.assign(
    ({ dataset }: { dataset?: TimeseriesDataset[] }) => {
      shown.senderDatasets = dataset;

      return null;
    },
    { requiredMetrics: ["totalActiveSenders"] }
  ),
}));
vi.mock("~/components/TimeseriesCharts/TotalUniqueAddressesChart", () => ({
  TotalUniqueAddressesChart: () => null,
}));
vi.mock("~/components/TimeseriesCharts/AddressFlowChart", () => ({
  AddressFlowChart: ({ role, headerControls }: RoleChartProps) => {
    shown.flowRole = role;

    return <>{headerControls}</>;
  },
}));
vi.mock("~/components/TimeseriesCharts/TotalAddressesChart", () => ({
  TotalAddressesChart: ({ role, headerControls }: RoleChartProps) => {
    shown.totalRole = role;

    return <>{headerControls}</>;
  },
}));
vi.mock("~/hooks/useTimeseriesQuery", () => ({
  useTimeseriesQuery: (input: {
    timeFrame?: string;
    granularity?: string;
    enabled?: boolean;
  }) => {
    dailyQuery.input = input;

    return {
      data: input.enabled ? dailyQuery.data : undefined,
      isError: false,
    };
  },
}));
vi.mock("~/api-client", () => ({
  api: {
    stats: {
      getAddressActivity: {
        useQuery: (
          input: { timeFrame: string },
          {
            select,
            enabled,
          }: { select: (res: { data: unknown }) => unknown; enabled: boolean }
        ) => {
          // In each render, the tab reads the activity of the time frame
          // first, then the recent activity of the overview.
          const isRecent = activityQuery.calls++ % 2 === 1;
          const data = isRecent ? activityQuery.recentData : activityQuery.data;

          if (!isRecent) {
            activityQuery.input = input;
          } else if (enabled) {
            activityQuery.recentTimeFrame = input.timeFrame;
          }

          return {
            data: data === undefined || !enabled ? undefined : select({ data }),
            isError: activityQuery.isError,
          };
        },
      },
    },
  },
}));

const ACTIVITY = {
  timeFrame: "30d",
  addresses: {
    uniqueActive: 900,
    new: 120,
    avgActiveDays: 4.25,
    minActiveDays: 1,
    maxActiveDays: 30,
  },
  senders: {
    uniqueActive: 500,
    new: 70,
    avgActiveDays: 6.5,
    minActiveDays: 1,
    maxActiveDays: 28,
  },
  receivers: {
    uniqueActive: 450,
    new: 60,
    avgActiveDays: 3,
    minActiveDays: 1,
    maxActiveDays: 12,
  },
  activeRollups: 31,
};

const RECENT_ACTIVITY = {
  ...ACTIVITY,
  addresses: {
    uniqueActive: 300,
    new: 45,
    avgActiveDays: 2,
    minActiveDays: 1,
    maxActiveDays: 9,
  },
  senders: {
    uniqueActive: 180,
    new: 25,
    avgActiveDays: 3,
    minActiveDays: 1,
    maxActiveDays: 8,
  },
  receivers: {
    uniqueActive: 150,
    new: 20,
    avgActiveDays: 2,
    minActiveDays: 1,
    maxActiveDays: 5,
  },
};

// Three daily periods. The last period is the current one.
const DAILY_DATASET = {
  id: "global",
  granularity: "day",
  currentPeriod: { timestamp: "2026-12-03T00:00:00.000Z" },
  source: {
    timestamp: [
      "2026-12-01T00:00:00.000Z",
      "2026-12-02T00:00:00.000Z",
      "2026-12-03T00:00:00.000Z",
    ],
    totalActiveAddresses: [100, 200, 10],
    totalActiveSenders: [40, 60, 5],
    totalActiveReceivers: [70, 50, 5],
  },
} as unknown as TimeseriesDataset;

// The periods of the chart are weeks. The last period is the current one.
const GLOBAL_DATASET = {
  id: "global",
  granularity: "week",
  currentPeriod: { timestamp: "2026-12-03T00:00:00.000Z" },
  source: {
    timestamp: [
      "2026-12-01T00:00:00.000Z",
      "2026-12-02T00:00:00.000Z",
      "2026-12-03T00:00:00.000Z",
    ],
    totalActiveAddresses: [700, 900, 10],
    totalActiveSenders: [300, 400, 5],
    totalActiveReceivers: [500, 450, 5],
    totalNewAddresses: [30, 50, 2],
    totalUniqueSenders: [10, 30, 1],
    // The current period has no churned value.
    totalChurnedAddresses: [20, 30, null],
    totalChurnedSenders: [8, 12, null],
    totalAddresses: [5000, 5100, 5110],
    totalSenders: [2000, 2050, 2052],
    totalReceivers: [3200, 3290, 3300],
  },
} as unknown as TimeseriesDataset;

function senderDataset(id: string, totalActiveSenders: (number | null)[]) {
  return {
    id,
    granularity: "day",
    source: {
      timestamp: ["2026-12-01T00:00:00.000Z", "2026-12-02T00:00:00.000Z"],
      totalActiveSenders,
    },
  } as unknown as TimeseriesDataset;
}

const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: { totalAddresses: 5110, totalSenders: 2052, totalReceivers: 3300 },
  categorized: { isLoading: false },
  global: { datasets: GLOBAL_DATASET, isLoading: false },
  isFiltered: false,
};

function renderTab(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<AddressesTab {...PROPS} {...props} />));

  return shown.cards;
}

function renderDetail(
  page: StatsSectionProps["page"],
  query: Record<string, string> = {},
  props: Partial<StatsSectionProps> = {}
) {
  router.query = { name: page ?? "", ...query };

  return renderTab({ variant: "detail", page, ...props });
}

function card(cards: MetricCardProps[], name: string) {
  return cards.find((c) => c.name === name);
}

/** The parts of the last distribution bar, or of the bar at an index. */
function parts(index?: number) {
  const bar = index === undefined ? shown.parts : shown.distributions[index];

  return bar?.map(({ label, value }) => [label, value]);
}

function names(cards: MetricCardProps[]) {
  return cards.map((c) => c.name);
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  shown.cards = [];
  shown.roleSelect = undefined;
  shown.flowRole = undefined;
  shown.totalRole = undefined;
  shown.senderDatasets = undefined;
  shown.parts = undefined;
  shown.distributions = [];
  shown.rangeBars = [];
  router.query = {};
  router.push.mockClear();
  router.replace.mockClear();
  activityQuery.input = undefined;
  activityQuery.recentTimeFrame = undefined;
  activityQuery.calls = 0;
  activityQuery.data = ACTIVITY;
  activityQuery.recentData = RECENT_ACTIVITY;
  activityQuery.isError = false;
  dailyQuery.input = undefined;
  dailyQuery.data = DAILY_DATASET;
});

describe("AddressesTab", () => {
  describe("when the tab is on the overview", () => {
    it("should show the total addresses first, then the other cards", () => {
      expect(names(renderTab())).toEqual([
        "Total Addresses",
        "Unique Active Addresses (30D)",
        "New Addresses (30D)",
        "Avg. Active Days (30D)",
        "Active Rollups",
      ]);
    });

    it("should show the active and the new addresses of the last 30 days", () => {
      const cards = renderTab();

      expect(activityQuery.recentTimeFrame).toBe("30d");
      expect(
        card(cards, "Unique Active Addresses (30D)")?.metric?.primary.value
      ).toBe(300);
      expect(card(cards, "New Addresses (30D)")?.metric?.primary.value).toBe(
        45
      );
    });

    it("should show the daily average of the last 30 days under the active card", () => {
      const cards = renderTab();

      expect(dailyQuery.input).toMatchObject({
        timeFrame: "30d",
        granularity: "day",
      });
      expect(card(cards, "Unique Active Addresses (30D)")?.secondaryValue).toBe(
        "150 daily average"
      );
    });

    it("should show a bar with the parts of the active addresses of the last 30 days", () => {
      renderTab();

      expect(parts()).toEqual([
        ["Senders only", 150],
        ["Senders and receivers", 30],
        ["Receivers only", 120],
      ]);
    });

    it("should show the average active days of the last 30 days, with a bar from the lowest to the highest active days", () => {
      const cards = renderTab();

      expect(card(cards, "Avg. Active Days (30D)")?.metric?.primary.value).toBe(
        2
      );
      expect(shown.rangeBars).toMatchObject([
        {
          value: 2,
          unit: "days",
          range: { min: { value: 1 }, max: { value: 9 } },
        },
      ]);
    });

    it("should read the address activity of all time", () => {
      renderTab();

      expect(activityQuery.input).toEqual({ timeFrame: "All" });
    });

    it("should show the total addresses of the all-time metrics", () => {
      const cards = renderTab();

      expect(card(cards, "Total Addresses")?.metric?.primary.value).toBe(5110);
    });

    it("should show the role selector with the addresses selected", () => {
      renderTab();

      expect(shown.roleSelect?.options.map((o) => o.label)).toEqual([
        "Addresses",
        "Senders",
        "Receivers",
      ]);
      expect(shown.roleSelect?.value).toBe("addresses");
    });

    it("should show the address flow and the total of the addresses", () => {
      renderTab();

      expect(shown.flowRole).toBe("addresses");
      expect(shown.totalRole).toBe("addresses");
    });
  });

  describe("when the user selects the senders on the overview", () => {
    it("should show the address flow and the total of the senders", () => {
      renderTab();
      act(() => shown.roleSelect?.onChange("senders"));

      expect(shown.flowRole).toBe("senders");
      expect(shown.totalRole).toBe("senders");
      expect(shown.roleSelect?.value).toBe("senders");
    });

    it("should show the cards of the senders, and the Active Rollups card", () => {
      renderTab();
      act(() => shown.roleSelect?.onChange("senders"));

      const cards = shown.cards;

      expect(names(cards)).toEqual([
        "Total Senders",
        "Unique Active Senders (30D)",
        "New Senders (30D)",
        "Avg. Active Days (30D)",
        "Active Rollups",
      ]);
      expect(card(cards, "Total Senders")?.metric?.primary.value).toBe(2052);
      expect(
        card(cards, "Unique Active Senders (30D)")?.metric?.primary.value
      ).toBe(180);
      expect(card(cards, "New Senders (30D)")?.metric?.primary.value).toBe(25);
      expect(card(cards, "Avg. Active Days (30D)")?.metric?.primary.value).toBe(
        3
      );
      expect(card(cards, "Active Rollups")?.metric?.primary.value).toBe(31);
    });

    it("should show a bar with the senders that only send, and the senders that also receive", () => {
      renderTab();
      act(() => shown.roleSelect?.onChange("senders"));

      expect(parts()).toEqual([
        ["Senders only", 150],
        ["Senders and receivers", 30],
      ]);
    });

    it("should not change the URL", () => {
      renderTab();
      act(() => shown.roleSelect?.onChange("senders"));

      expect(router.push).not.toHaveBeenCalled();
      expect(router.replace).not.toHaveBeenCalled();
    });
  });

  describe("when the tab is on the detail page of the active addresses", () => {
    it("should show the cards of the addresses for the time frame of the URL", () => {
      const cards = renderDetail("active-addresses", { timeFrame: "90d" });

      expect(activityQuery.input).toEqual({ timeFrame: "90d" });
      expect(names(cards)).toEqual([
        "Unique Active Addresses",
        "Avg. Active Addresses",
        "Avg. Active Senders",
        "Avg. Active Receivers",
        "Avg. Active Days",
      ]);
      expect(
        card(cards, "Unique Active Addresses")?.metric?.primary.value
      ).toBe(900);
      expect(card(cards, "Avg. Active Days")?.metric?.primary.value).toBe(4.25);
    });

    it("should show a bar with the addresses that only send, that send and receive, and that only receive", () => {
      renderDetail("active-addresses");

      // An address that sends and receives counts one time.
      expect(parts()).toEqual([
        ["Senders only", 450],
        ["Senders and receivers", 50],
        ["Receivers only", 400],
      ]);
    });

    it("should show the average of the closed periods of the chart for each role, with a bar from the lowest to the highest period", () => {
      const cards = renderDetail("active-addresses", { timeFrame: "90d" });
      const [addresses, senders, receivers] = shown.rangeBars;

      expect(dailyQuery.input?.enabled).toBe(false);
      expect(card(cards, "Avg. Active Addresses")?.metric?.primary.value).toBe(
        800
      );
      expect(addresses).toMatchObject({
        value: 800,
        valueLabel: "Weekly average",
        range: {
          min: {
            label: "Lowest week",
            value: 700,
            detail: "in the week of Dec 1, 2026",
          },
          max: {
            label: "Highest week",
            value: 900,
            detail: "in the week of Dec 2, 2026",
          },
        },
      });
      expect(card(cards, "Avg. Active Senders")?.metric?.primary.value).toBe(
        350
      );
      expect(senders).toMatchObject({
        value: 350,
        range: { min: { value: 300 }, max: { value: 400 } },
      });
      expect(card(cards, "Avg. Active Receivers")?.metric?.primary.value).toBe(
        475
      );
      expect(receivers).toMatchObject({
        value: 475,
        range: { min: { value: 450 }, max: { value: 500 } },
      });
    });

    it("should show a bar from the lowest to the highest active days of one address on the Avg. Active Days card", () => {
      renderDetail("active-addresses");

      expect(shown.rangeBars.at(-1)).toMatchObject({
        value: 4.25,
        unit: "days",
        range: { min: { value: 1 }, max: { value: 30 } },
      });
    });

    it("should not show the daily average under the unique active card", () => {
      const cards = renderDetail("active-addresses");

      expect(
        card(cards, "Unique Active Addresses")?.secondaryValue
      ).toBeUndefined();
    });

    it("should not show the role selector", () => {
      renderDetail("active-addresses");

      expect(shown.roleSelect).toBeUndefined();
    });
  });

  describe("when the URL of the active addresses page has a role", () => {
    it("should show the active days of the addresses", () => {
      const cards = renderDetail("active-addresses", { role: "senders" });

      expect(card(cards, "Avg. Active Days")?.metric?.primary.value).toBe(4.25);
      expect(card(cards, "Avg. Active Days")?.description).toContain(
        "one of the active addresses"
      );
    });
  });

  describe("when the time frame is one day", () => {
    it("should not show the Avg. Active Days card", () => {
      const cards = renderDetail("active-addresses", { timeFrame: "1d" });

      expect(names(cards)).not.toContain("Avg. Active Days");
    });
  });

  describe("when the URL has a role", () => {
    it("should show the address flow of that role", () => {
      const cards = renderDetail("address-flow", { role: "receivers" });

      expect(shown.roleSelect?.value).toBe("receivers");
      expect(shown.flowRole).toBe("receivers");
      expect(
        card(cards, "Unique Active Receivers")?.metric?.primary.value
      ).toBe(450);
    });

    it("should tell that a self-send does not make a receiver", () => {
      const cards = renderDetail("address-flow", { role: "receivers" });

      expect(card(cards, "Unique Active Receivers")?.description).toContain(
        "A self-send does not make an address a receiver."
      );
    });
  });

  describe("when the tab is on the detail page of the address flow", () => {
    it("should show a bar with the new and the returning addresses of the time frame", () => {
      const cards = renderDetail("address-flow");

      expect(
        card(cards, "Unique Active Addresses")?.metric?.primary.value
      ).toBe(900);
      expect(parts(0)).toEqual([
        ["New", 120],
        ["Returning", 780],
      ]);
    });

    it("should show the average of the new, the returning and the churned addresses in the periods of the chart, with a bar from the lowest to the highest period", () => {
      const cards = renderDetail("address-flow", { timeFrame: "90d" });
      const [newBar, returningBar, churnedBar] = shown.rangeBars;

      expect(names(cards)).toEqual([
        "Unique Active Addresses",
        "Avg. New Addresses",
        "Avg. Returning Addresses",
        "Avg. Churned Addresses",
        "Avg. Net Growth",
        "New vs. Churned Addresses",
      ]);
      expect(card(cards, "Avg. New Addresses")?.metric?.primary.value).toBe(40);
      expect(newBar).toMatchObject({
        value: 40,
        range: {
          min: { value: 30, detail: "in the week of Dec 1, 2026" },
          max: { value: 50, detail: "in the week of Dec 2, 2026" },
        },
      });
      expect(
        card(cards, "Avg. Returning Addresses")?.metric?.primary.value
      ).toBe(760);
      expect(returningBar).toMatchObject({
        value: 760,
        range: { min: { value: 670 }, max: { value: 850 } },
      });
      expect(card(cards, "Avg. Churned Addresses")?.metric?.primary.value).toBe(
        25
      );
      expect(churnedBar).toMatchObject({
        value: 25,
        range: { min: { value: 20 }, max: { value: 30 } },
      });
    });

    it("should show the average net growth of one period, with a bar from the lowest to the highest period", () => {
      const cards = renderDetail("address-flow");
      const netGrowthBar = shown.rangeBars[3];

      expect(card(cards, "Avg. Net Growth")?.metric?.primary.value).toBe(15);
      expect(netGrowthBar).toMatchObject({
        value: 15,
        range: {
          min: { value: 10, detail: "in the week of Dec 1, 2026" },
          max: { value: 20, detail: "in the week of Dec 2, 2026" },
        },
      });
    });

    it("should show a bar with the average new and the average churned addresses of one period", () => {
      const cards = renderDetail("address-flow");

      expect(
        card(cards, "New vs. Churned Addresses")?.metric?.primary.value
      ).toBe(15);
      expect(parts()).toEqual([
        ["New", 40],
        ["Churned", 25],
      ]);
    });

    it("should show the averages of the role of the URL", () => {
      const cards = renderDetail("address-flow", { role: "senders" });

      expect(card(cards, "Avg. Returning Senders")?.metric?.primary.value).toBe(
        330
      );
      expect(card(cards, "Avg. Churned Senders")?.metric?.primary.value).toBe(
        10
      );
    });
  });

  describe("when the periods of the address flow chart are hours", () => {
    it("should not show the card of the churned addresses", () => {
      const cards = renderDetail(
        "address-flow",
        { timeFrame: "1d" },
        {
          global: {
            datasets: {
              ...GLOBAL_DATASET,
              granularity: "hour",
            } as TimeseriesDataset,
            isLoading: false,
          },
        }
      );

      expect(names(cards)).toEqual([
        "Unique Active Addresses",
        "Avg. New Addresses",
        "Avg. Returning Addresses",
      ]);
      expect(names(cards)).not.toContain("Avg. Net Growth");
    });
  });

  describe("when the URL has an unknown role", () => {
    it("should select the addresses", () => {
      renderDetail("address-flow", { role: "contracts" });

      expect(shown.flowRole).toBe("addresses");
    });
  });

  describe("when the user selects a role on the detail page of the address flow", () => {
    it("should keep the role in the URL", () => {
      renderDetail("address-flow");
      act(() => shown.roleSelect?.onChange("senders"));

      const [call] = [...router.push.mock.calls, ...router.replace.mock.calls];

      expect(JSON.stringify(call)).toContain('"role":"senders"');
    });
  });

  describe("when the tab is on the detail page of the total addresses", () => {
    it("should show the total of each role in the last period of the chart", () => {
      const cards = renderDetail("total-addresses", {}, { metrics: {} });

      expect(names(cards)).toEqual([
        "Total Addresses",
        "Total Senders",
        "Total Receivers",
      ]);
      expect(card(cards, "Total Addresses")?.metric?.primary.value).toBe(5110);
      expect(card(cards, "Total Senders")?.metric?.primary.value).toBe(2052);
      expect(card(cards, "Total Receivers")?.metric?.primary.value).toBe(3300);
    });

    it("should show the role selector with the addresses selected", () => {
      renderDetail("total-addresses");

      expect(shown.roleSelect?.value).toBe("addresses");
      expect(shown.totalRole).toBe("addresses");
    });
  });

  describe("when the URL of the total addresses page has a role", () => {
    it("should show the chart of that role and the total of each role", () => {
      const cards = renderDetail(
        "total-addresses",
        { role: "senders" },
        { metrics: {} }
      );

      expect(shown.totalRole).toBe("senders");
      expect(names(cards)).toEqual([
        "Total Addresses",
        "Total Senders",
        "Total Receivers",
      ]);
      expect(card(cards, "Total Senders")?.metric?.primary.value).toBe(2052);
    });
  });

  describe("when the user selects a role on the detail page of the total addresses", () => {
    it("should keep the role in the URL", () => {
      renderDetail("total-addresses");
      act(() => shown.roleSelect?.onChange("receivers"));

      const [call] = [...router.push.mock.calls, ...router.replace.mock.calls];

      expect(JSON.stringify(call)).toContain('"role":"receivers"');
    });
  });

  describe("when the tab is on the detail page of the new senders and receivers", () => {
    it("should show the new senders and the new receivers of the time frame", () => {
      const cards = renderDetail("total-unique-addresses");

      expect(card(cards, "New Senders")?.metric?.primary.value).toBe(70);
      expect(card(cards, "New Receivers")?.metric?.primary.value).toBe(60);
    });

    it("should not show the role selector", () => {
      renderDetail("total-unique-addresses");

      expect(shown.roleSelect).toBeUndefined();
    });
  });

  describe("when the tab is on the detail page of the active rollups", () => {
    it("should show the active rollups of the time frame", () => {
      const cards = renderDetail("active-rollups");

      expect(names(cards)).toEqual(["Active Rollups"]);
      expect(card(cards, "Active Rollups")?.metric?.primary.value).toBe(31);
    });

    it("should not read the activity of the last 30 days of the overview", () => {
      renderDetail("active-rollups");

      expect(activityQuery.recentTimeFrame).toBeUndefined();
    });
  });

  describe("when the active senders have a dataset for each rollup", () => {
    it("should give the chart one dataset for the rollups and one for the other senders", () => {
      renderTab({
        categorized: {
          datasets: [
            senderDataset("category-other", [7, 9]),
            senderDataset("rollup-base", [2, 1]),
            senderDataset("rollup-arbitrum", [3, null]),
          ],
          isLoading: false,
        },
      });

      expect(shown.senderDatasets?.map((d) => d.id)).toEqual([
        "category-rollup",
        "category-other",
      ]);
      expect(
        shown.senderDatasets?.map((d) => d.source.totalActiveSenders)
      ).toEqual([
        [5, 1],
        [7, 9],
      ]);
    });
  });

  describe("when the active senders have no dataset of a rollup", () => {
    it("should give the chart the datasets with no change", () => {
      renderTab({
        categorized: {
          datasets: [
            senderDataset("category-rollup", [5, 1]),
            senderDataset("category-other", [7, 9]),
          ],
          isLoading: false,
        },
      });

      expect(shown.senderDatasets?.map((d) => d.id)).toEqual([
        "category-rollup",
        "category-other",
      ]);
    });
  });

  describe("when a filter is set", () => {
    it("should mark the cards as network-wide", () => {
      const cards = renderDetail("active-senders", {}, { isFiltered: true });

      expect(names(cards)).toEqual([
        "Unique Active Senders",
        "Avg. Active Senders",
      ]);
      expect(cards.every((c) => c.badge)).toBe(true);
    });
  });

  describe("when the address activity loads", () => {
    it("should show the cards as loading", () => {
      activityQuery.data = undefined;

      expect(
        card(renderDetail("active-rollups"), "Active Rollups")?.metric?.primary
          .value
      ).toBeUndefined();
    });
  });

  describe("when no address is active in the time frame", () => {
    it("should show no bar on the unique active card", () => {
      const none = { uniqueActive: 0, new: 0, avgActiveDays: 0 };

      activityQuery.data = {
        ...ACTIVITY,
        addresses: none,
        senders: none,
        receivers: none,
      };
      renderDetail("active-addresses");

      expect(shown.parts).toBeUndefined();
    });
  });

  describe("when the address activity is not available", () => {
    it("should show the cards with no value", () => {
      activityQuery.data = undefined;
      activityQuery.isError = true;

      expect(
        card(renderDetail("active-rollups"), "Active Rollups")?.metric?.primary
          .value
      ).toBeNull();
    });
  });
});

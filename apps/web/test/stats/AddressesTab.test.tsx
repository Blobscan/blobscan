// @vitest-environment happy-dom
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

    return (
      <>
        {controls}
        {children}
      </>
    );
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
  ActiveSendersChart: () => null,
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
  addresses: { uniqueActive: 900, new: 120, avgActiveDays: 4.25 },
  senders: { uniqueActive: 500, new: 70, avgActiveDays: 6.5 },
  receivers: { uniqueActive: 450, new: 60, avgActiveDays: 3 },
  activeRollups: 31,
};

const RECENT_ACTIVITY = {
  ...ACTIVITY,
  addresses: { uniqueActive: 300, new: 45, avgActiveDays: 2 },
  senders: { uniqueActive: 180, new: 25, avgActiveDays: 3 },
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
    totalAddresses: [5000, 5100, 5110],
    totalSenders: [2000, 2050, 2052],
  },
} as unknown as TimeseriesDataset;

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

function names(cards: MetricCardProps[]) {
  return cards.map((c) => c.name);
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  shown.cards = [];
  shown.roleSelect = undefined;
  shown.flowRole = undefined;
  shown.totalRole = undefined;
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
        "Avg. Active Days",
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
        "Avg. Active Days",
        "Active Rollups",
      ]);
      expect(card(cards, "Total Senders")?.metric?.primary.value).toBe(2052);
      expect(
        card(cards, "Unique Active Senders (30D)")?.metric?.primary.value
      ).toBe(180);
      expect(card(cards, "New Senders (30D)")?.metric?.primary.value).toBe(25);
      expect(card(cards, "Avg. Active Days")?.metric?.primary.value).toBe(6.5);
      expect(card(cards, "Active Rollups")?.metric?.primary.value).toBe(31);
    });

    it("should not change the URL", () => {
      renderTab();
      act(() => shown.roleSelect?.onChange("senders"));

      expect(router.push).not.toHaveBeenCalled();
      expect(router.replace).not.toHaveBeenCalled();
    });
  });

  describe("when the tab is on the detail page of the active addresses", () => {
    it("should show the cards of the time frame of the URL", () => {
      const cards = renderDetail("active-addresses", { timeFrame: "90d" });

      expect(activityQuery.input).toEqual({ timeFrame: "90d" });
      expect(names(cards)).toEqual([
        "Unique Active Addresses",
        "Unique Active Senders",
        "Unique Active Receivers",
        "Avg. Active Days",
      ]);
      expect(
        card(cards, "Unique Active Addresses")?.metric?.primary.value
      ).toBe(900);
      expect(card(cards, "Unique Active Senders")?.metric?.primary.value).toBe(
        500
      );
      expect(
        card(cards, "Unique Active Receivers")?.metric?.primary.value
      ).toBe(450);
      expect(card(cards, "Avg. Active Days")?.metric?.primary.value).toBe(4.25);
    });

    it("should show the average of the closed days under each active card", () => {
      const cards = renderDetail("active-addresses", { timeFrame: "90d" });

      expect(dailyQuery.input).toMatchObject({
        timeFrame: "90d",
        granularity: "day",
        enabled: true,
      });
      expect(card(cards, "Unique Active Addresses")?.secondaryValue).toBe(
        "150 daily average"
      );
      expect(card(cards, "Unique Active Senders")?.secondaryValue).toBe(
        "50 daily average"
      );
    });

    it("should not show the role selector", () => {
      renderDetail("active-addresses");

      expect(shown.roleSelect).toBeUndefined();
    });
  });

  describe("when the time frame is one day", () => {
    it("should not show the Avg. Active Days card", () => {
      const cards = renderDetail("active-addresses", { timeFrame: "1d" });

      expect(names(cards)).toEqual([
        "Unique Active Addresses",
        "Unique Active Senders",
        "Unique Active Receivers",
      ]);
    });

    it("should not show a daily average", () => {
      const cards = renderDetail("active-addresses", { timeFrame: "1d" });

      expect(dailyQuery.input?.enabled).toBe(false);
      expect(
        card(cards, "Unique Active Addresses")?.secondaryValue
      ).toBeUndefined();
    });
  });

  describe("when the URL has a role", () => {
    it("should show the address flow of that role", () => {
      const cards = renderDetail("address-flow", { role: "receivers" });

      expect(shown.roleSelect?.value).toBe("receivers");
      expect(shown.flowRole).toBe("receivers");
      expect(card(cards, "New Receivers")?.metric?.primary.value).toBe(60);
    });

    it("should tell that a self-send does not make a receiver", () => {
      const cards = renderDetail("address-flow", { role: "receivers" });

      expect(card(cards, "New Receivers")?.description).toContain(
        "A self-send does not make an address a receiver."
      );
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
    it("should show the total addresses of the last period of the chart", () => {
      const cards = renderDetail("total-addresses", {}, { metrics: {} });

      expect(names(cards)).toEqual(["Total Addresses"]);
      expect(card(cards, "Total Addresses")?.metric?.primary.value).toBe(5110);
    });

    it("should show the role selector with the addresses selected", () => {
      renderDetail("total-addresses");

      expect(shown.roleSelect?.value).toBe("addresses");
      expect(shown.totalRole).toBe("addresses");
    });
  });

  describe("when the URL of the total addresses page has a role", () => {
    it("should show the total of that role", () => {
      const cards = renderDetail(
        "total-addresses",
        { role: "senders" },
        { metrics: {} }
      );

      expect(shown.totalRole).toBe("senders");
      expect(names(cards)).toEqual(["Total Senders"]);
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

  describe("when a filter is set", () => {
    it("should mark the cards as network-wide", () => {
      const cards = renderDetail("active-senders", {}, { isFiltered: true });

      expect(names(cards)).toEqual(["Unique Active Senders"]);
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

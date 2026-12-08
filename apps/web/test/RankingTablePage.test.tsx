// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RankingTablePage } from "~/components/Rankings/RankingTablePage";
import type { Ranking } from "~/components/Rankings/helpers";
import { ETHER, ranking, rankingItem } from "./helpers/ranking-fixtures";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

type QueryInput = Record<string, unknown>;

const { router, query } = vi.hoisted(() => ({
  router: {
    isReady: true,
    pathname: "/rankings/rollups",
    query: {} as Record<string, string>,
    push: vi.fn(),
    replace: vi.fn(),
  },
  query: {
    data: undefined as unknown,
    inputs: [] as Record<string, unknown>[],
  },
}));

vi.mock("next/compat/router", () => ({ useRouter: () => router }));
vi.mock("~/api-client", () => ({
  api: {
    rankings: {
      get: {
        useQuery: (input: QueryInput, { enabled }: { enabled: boolean }) => {
          if (enabled) {
            query.inputs.push(input);
          }

          return {
            data: enabled ? query.data : undefined,
            isLoading: !enabled || query.data === undefined,
            error: null,
          };
        },
      },
    },
  },
}));
vi.mock("~/hooks/useIsMainnet", () => ({ useIsMainnet: () => true }));
vi.mock("~/components/SeoMetaTags", () => ({ SeoMetaTags: () => null }));
vi.mock("~/pages/_error", () => ({ default: () => null }));
// The rollup icons are SVG files that the tests cannot load.
vi.mock("@blobscan/rollups/icons", () => ({
  rollupIcons: new Proxy({}, { get: () => () => null }),
}));

const RANKING = ranking({
  totalItems: 120,
  items: [
    rankingItem({
      rank: 1,
      previousRank: 2,
      rollup: "base",
      share: 0.6,
      metrics: {
        totalBlobs: 600,
        totalTransactions: 100,
        totalFee: 2n * ETHER,
        totalFeeUsd: 5000,
        totalBlobUsageSize: 512n,
        totalBlobSize: 1024n,
      },
    }),
    rankingItem({
      rank: null,
      previousRank: null,
      rollup: "arbitrum",
      share: null,
      metrics: { totalBlobs: 300, totalFee: null, totalBlobBaseFee: ETHER },
    }),
  ],
});

const { container, render } = setupReducedMotionRoot();

async function renderPage({
  url = {},
  data = RANKING,
  entity = "rollup",
}: {
  url?: Record<string, string>;
  data?: Ranking;
  entity?: "rollup" | "address";
} = {}) {
  router.query = url;
  query.data = data;

  await render(<RankingTablePage entity={entity} />);

  const findButton = (text: string) => {
    const button = [...container.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === text
    );

    if (!button) {
      throw new Error(`No button has the text "${text}"`);
    }

    return button;
  };

  return {
    // The input of the last request.
    input: query.inputs[query.inputs.length - 1],
    headers: [...container.querySelectorAll("th")],
    rows: [...container.querySelectorAll("tbody tr")].map((row) =>
      [...row.querySelectorAll("td")].map((cell) => cell.textContent)
    ),
    click: (text: string) => act(() => findButton(text).click()),
    // The query of the URL that the page asked the router for.
    pushedQuery: () =>
      (router.push.mock.calls[0]?.[0] as { query: Record<string, string> })
        ?.query,
  };
}

beforeEach(() => {
  router.push.mockClear();
  router.pathname = "/rankings/rollups";
  query.inputs = [];
});

describe("RankingTablePage", () => {
  describe("when the URL has no params", () => {
    it("should request the first page of the ranking by blobs for 24 hours", async () => {
      const { input } = await renderPage();

      expect(input).toEqual({
        entity: "rollup",
        metric: "blobs",
        timeFrame: "1d",
        sort: "desc",
        p: 1,
        ps: 25,
      });
    });
  });

  describe("when the URL has params", () => {
    it("should request the ranking that the params describe", async () => {
      const { input } = await renderPage({
        entity: "address",
        url: { timeFrame: "7d", metric: "fees", sort: "asc", p: "3", ps: "50" },
      });

      expect(input).toEqual({
        entity: "address",
        metric: "fees",
        timeFrame: "7d",
        sort: "asc",
        p: 3,
        ps: 50,
      });
    });
  });

  describe("when the URL has incorrect params", () => {
    it("should use the default values", async () => {
      const { input } = await renderPage({
        url: {
          timeFrame: "365d",
          metric: "gas",
          sort: "up",
          p: "0",
          ps: "100",
        },
      });

      expect(input).toEqual({
        entity: "rollup",
        metric: "blobs",
        timeFrame: "1d",
        sort: "desc",
        p: 1,
        ps: 25,
      });
    });
  });

  describe("when the ranking has rows", () => {
    it("should show the columns of the table", async () => {
      const { headers } = await renderPage();

      expect(headers.map((header) => header.textContent)).toEqual([
        "Rank",
        "Rollup",
        "Movement",
        "Blobs",
        "Blob transactions",
        "Fees",
        "Blob usage size",
        "Efficiency",
        "Share",
      ]);
    });

    it("should name the entity column after the ranked entity", async () => {
      const { headers } = await renderPage({ entity: "address" });

      expect(headers[1]?.textContent).toBe("Sender address");
    });

    it("should show the values of each row", async () => {
      const { rows } = await renderPage();

      expect(rows[0]).toEqual([
        "1",
        "Base",
        "1",
        "600",
        "100",
        "2 Ether$5,000.00",
        "512 B",
        "50%",
        "60%",
      ]);
    });

    it("should show the rows that have no rank", async () => {
      const { rows } = await renderPage({ url: { metric: "fees" } });

      expect(rows).toHaveLength(2);
      expect(rows[1]?.[0]).toBe("–");
      expect(rows[1]?.[2]).toBe("");
      expect(rows[1]?.[5]).toBe("1 EtherTotal fee not available");
      expect(rows[1]?.[8]).toBe("–");
    });

    it("should show the number of ranked entities", async () => {
      await renderPage();

      expect(container.textContent).toContain("120 rollups");
    });

    it("should mark the column that orders the table", async () => {
      const { headers } = await renderPage({ url: { metric: "fees" } });

      expect(headers[5]?.getAttribute("aria-sort")).toBe("descending");
      expect(headers[3]?.getAttribute("aria-sort")).toBeNull();
    });
  });

  describe("when the user clicks the header of another metric", () => {
    it("should order by that metric from the largest value, on the first page", async () => {
      const { click, pushedQuery } = await renderPage({
        url: { timeFrame: "7d", metric: "blobs", sort: "asc", p: "2" },
      });

      click("Fees");

      expect(pushedQuery()).toEqual({
        timeFrame: "7d",
        metric: "fees",
        sort: "desc",
      });
    });
  });

  describe("when the user clicks the header of the active metric", () => {
    it("should change the order to ascending", async () => {
      const { click, pushedQuery } = await renderPage();

      click("Blobs");

      expect(pushedQuery()).toEqual({ metric: "blobs", sort: "asc" });
    });

    it("should change the order back to descending", async () => {
      const { click, pushedQuery } = await renderPage({
        url: { metric: "blobs", sort: "asc" },
      });

      click("Blobs");

      expect(pushedQuery()).toEqual({ metric: "blobs", sort: "desc" });
    });
  });

  describe("when the user selects a page", () => {
    it("should put the page number in the URL and keep the other params", async () => {
      const { pushedQuery } = await renderPage({
        url: { timeFrame: "30d", metric: "usageSize" },
      });

      act(() =>
        container
          .querySelector<HTMLButtonElement>('button[aria-label="Page 2"]')
          ?.click()
      );

      expect(pushedQuery()).toEqual({
        timeFrame: "30d",
        metric: "usageSize",
        p: "2",
      });
    });

    it("should show the pages for the number of ranked entities", async () => {
      await renderPage({ url: { ps: "50" } });

      // 120 entities with 50 on each page are 3 pages.
      expect(
        container.querySelector('button[aria-label="Page 3"]')
      ).not.toBeNull();
      expect(container.querySelector('button[aria-label="Page 4"]')).toBeNull();
    });
  });

  describe("when the ranking has no rows", () => {
    it("should show the empty state", async () => {
      await renderPage({ data: ranking() });

      expect(container.textContent).toContain("No activity in this window");
      expect(container.querySelector("table")).toBeNull();
    });
  });

  describe("when the page renders", () => {
    it("should link back to the rankings page with the same window", async () => {
      await renderPage({ url: { timeFrame: "7d" } });

      const link = [...container.querySelectorAll("a")].find(
        (a) => a.textContent === "Rankings"
      );

      expect(link?.getAttribute("href")).toBe("/rankings?timeFrame=7d");
    });
  });
});

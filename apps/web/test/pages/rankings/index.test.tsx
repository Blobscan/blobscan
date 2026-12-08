// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Ranking } from "~/components/Rankings/helpers";
import Rankings from "~/pages/rankings/index";
import { ETHER, ranking } from "../../helpers/ranking-fixtures";
import { setupReducedMotionRoot } from "../../helpers/reduced-motion-root";
import {
  getOptions,
  openOptions,
  selectOption,
} from "../../helpers/select-options";

type QueryInput = {
  entity: string;
  category?: string;
  metric: string;
  timeFrame: string;
  ps: number;
};

const { router, query } = vi.hoisted(() => ({
  router: {
    isReady: true,
    pathname: "/rankings",
    query: {} as Record<string, string>,
    push: vi.fn(),
    replace: vi.fn(),
  },
  query: {
    data: undefined as unknown,
    inputs: [] as {
      entity: string;
      category?: string;
      metric: string;
      timeFrame: string;
      ps: number;
    }[],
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
            isError: false,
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
// ECharts does not draw in happy-dom.
vi.mock("~/components/Rankings/BlobSpaceShareTreemap", () => ({
  BlobSpaceShareTreemap: () => <div data-testid="treemap" />,
}));
// The rollup icons are SVG files that the tests cannot load.
vi.mock("@blobscan/rollups/icons", () => ({
  rollupIcons: new Proxy({}, { get: () => () => null }),
}));

const { container, render } = setupReducedMotionRoot();

async function renderPage({
  url = {},
  data,
}: { url?: Record<string, string>; data?: Ranking } = {}) {
  router.query = url;
  query.data = data;
  query.inputs = [];

  await render(<Rankings />);

  // Each card makes one request. A render makes each request again, so the
  // test keeps one input for each ranking.
  const inputs = [
    ...new Map(
      query.inputs.map((input) => [
        `${input.entity}/${input.metric}/${input.ps}`,
        input,
      ])
    ).values(),
  ];

  // The bar has the time frame selector and then the category selector.
  const [selectorButton, categoryButton] = [
    ...container.querySelectorAll<HTMLElement>(
      'button[aria-haspopup="listbox"]'
    ),
  ];

  return {
    inputs,
    cardInputs: inputs.filter(({ ps }) => ps === 10),
    categoryButton,
    selectorButton,
  };
}

beforeEach(() => {
  router.push.mockClear();
});

describe("Rankings", () => {
  describe("when the URL has no time frame", () => {
    it("should select the window of 24 hours", async () => {
      const { selectorButton } = await renderPage();

      expect(selectorButton?.textContent).toBe("24H");
    });

    it("should request each ranking for 24 hours", async () => {
      const { inputs } = await renderPage();

      expect(inputs.length).toBeGreaterThan(0);
      expect(new Set(inputs.map(({ timeFrame }) => timeFrame))).toEqual(
        new Set(["1d"])
      );
    });
  });

  describe("when the URL has a time frame", () => {
    it("should select that window", async () => {
      const { selectorButton } = await renderPage({ url: { timeFrame: "7d" } });

      expect(selectorButton?.textContent).toBe("7D");
    });

    it("should request each ranking for that window", async () => {
      const { inputs } = await renderPage({ url: { timeFrame: "7d" } });

      expect(new Set(inputs.map(({ timeFrame }) => timeFrame))).toEqual(
        new Set(["7d"])
      );
    });
  });

  describe("when the URL has a time frame that the rankings do not have", () => {
    it("should use the window of 24 hours", async () => {
      const { selectorButton, inputs } = await renderPage({
        url: { timeFrame: "365d" },
      });

      expect(selectorButton?.textContent).toBe("24H");
      expect(inputs[0]?.timeFrame).toBe("1d");
    });
  });

  describe("when the user selects a window", () => {
    it("should put the time frame of the window in the URL", async () => {
      const { selectorButton } = await renderPage();

      await openOptions(selectorButton);
      await selectOption(
        getOptions().find((option) => option.textContent === "1M")
      );

      expect(router.push).toHaveBeenCalledWith(
        { pathname: "/rankings", query: { timeFrame: "30d" } },
        undefined,
        { shallow: true }
      );
    });
  });

  describe("when the URL has no category", () => {
    it("should select the Rollup category and show the treemap", async () => {
      const { categoryButton } = await renderPage();

      expect(categoryButton?.textContent).toBe("Rollup");
      expect(container.querySelector('[data-testid="treemap"]')).not.toBeNull();
    });

    it("should request the top 10 of each metric for the rollups only", async () => {
      const { cardInputs } = await renderPage();

      expect(
        cardInputs.map(({ entity, metric }) => `${entity}/${metric}`)
      ).toEqual([
        "rollup/blobs",
        "rollup/transactions",
        "rollup/fees",
        "rollup/usageSize",
      ]);
    });

    it("should request all the rollups by blobs for the treemap", async () => {
      const { inputs } = await renderPage();

      expect(inputs).toContainEqual({
        entity: "rollup",
        metric: "blobs",
        timeFrame: "1d",
        ps: 50,
      });
    });

    it("should show no cards with the network totals", async () => {
      await renderPage({
        data: ranking({ totals: { totalFee: 3n * ETHER, totalFeeUsd: 9000 } }),
      });

      expect(container.textContent).not.toContain("Total fee");
    });
  });

  describe("when the URL has the category other", () => {
    it("should select the Other category", async () => {
      const { categoryButton } = await renderPage({
        url: { category: "other" },
      });

      expect(categoryButton?.textContent).toBe("Other");
    });

    it("should request the top 10 of each metric for the senders with no rollup label", async () => {
      const { cardInputs } = await renderPage({ url: { category: "other" } });

      expect(
        cardInputs.map(
          ({ entity, category, metric }) => `${entity}/${category}/${metric}`
        )
      ).toEqual([
        "address/other/blobs",
        "address/other/transactions",
        "address/other/fees",
        "address/other/usageSize",
      ]);
    });

    it("should request the senders with no rollup label by blobs for the treemap", async () => {
      const { inputs } = await renderPage({ url: { category: "other" } });

      expect(container.querySelector('[data-testid="treemap"]')).not.toBeNull();
      expect(inputs).toContainEqual({
        entity: "address",
        category: "other",
        metric: "blobs",
        timeFrame: "1d",
        ps: 50,
      });
    });
  });

  describe("when the URL has a category that the page does not have", () => {
    it("should select the Rollup category", async () => {
      const { categoryButton } = await renderPage({
        url: { category: "addresses" },
      });

      expect(categoryButton?.textContent).toBe("Rollup");
    });
  });

  describe("when the user selects the Other category", () => {
    it("should put the category in the URL", async () => {
      const { categoryButton } = await renderPage();

      await openOptions(categoryButton);
      await selectOption(
        getOptions().find((option) => option.textContent === "Other")
      );

      expect(router.push).toHaveBeenCalledWith(
        { pathname: "/rankings", query: { category: "other" } },
        undefined,
        { shallow: true }
      );
    });
  });
});

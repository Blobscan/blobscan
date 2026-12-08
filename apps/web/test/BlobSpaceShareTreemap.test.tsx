// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ROLLUP_DEFINITIONS } from "@blobscan/rollups";

import { BlobSpaceShareTreemap } from "~/components/Rankings/BlobSpaceShareTreemap";
import type { BlobSpaceShareTreemapProps } from "~/components/Rankings/BlobSpaceShareTreemap";
import { CATEGORY_COLORS } from "~/defintions/categories";
import { ranking, rankingItem } from "./helpers/ranking-fixtures";
import { renderInDocument } from "./helpers/render";

type Tile = {
  name: string;
  value: number;
  itemStyle: { color: string };
  label: { show: boolean };
};

type Option = {
  tooltip: { formatter: (params: { data?: Tile }) => string };
  series: [
    {
      type: string;
      data: Tile[];
      label: { formatter: (params: { data: Tile }) => string };
    }
  ];
};

const { chart, theme } = vi.hoisted(() => ({
  chart: { option: undefined as unknown },
  theme: { mode: "light" },
}));

// ECharts does not draw in happy-dom, so the tests read the option that the
// component gives to the chart.
vi.mock("echarts-for-react/lib/core", () => ({
  default: ({ option }: { option: unknown }) => {
    chart.option = option;

    return <div data-testid="chart" />;
  },
}));
vi.mock("~/echarts", () => ({ default: {} }));
vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: theme.mode }),
}));

// Base has 60 of the 100 blobs of the network, Arbitrum has 30, and the
// senders with no rollup label have 10.
const RANKING = ranking({
  items: [
    rankingItem({ rollup: "base", metrics: { totalBlobs: 60 } }),
    rankingItem({ rollup: "arbitrum", metrics: { totalBlobs: 30 } }),
  ],
  totals: { totalBlobs: 100 },
  other: { totalBlobs: 10 },
});

let rendered: ReturnType<typeof renderInDocument> | undefined;

function renderTreemap(props: Partial<BlobSpaceShareTreemapProps>) {
  rendered = renderInDocument(
    <BlobSpaceShareTreemap entity="rollup" {...props} />
  );

  const option = chart.option as Option | undefined;
  const tiles = option?.series[0].data ?? [];

  return {
    container: rendered.container,
    option,
    tiles,
    tile: (name: string) => {
      const tile = tiles.find((t) => t.name === name);

      if (!tile) {
        throw new Error(`No tile has the name "${name}"`);
      }

      return tile;
    },
  };
}

beforeEach(() => {
  chart.option = undefined;
  theme.mode = "light";
});

afterEach(() => {
  rendered?.unmount();
  rendered = undefined;
});

describe("BlobSpaceShareTreemap", () => {
  describe("when the ranking has rollups", () => {
    it("should draw a treemap", () => {
      const { option } = renderTreemap({ ranking: RANKING });

      expect(option?.series[0].type).toBe("treemap");
    });

    it("should give each rollup a tile with its blobs as the value", () => {
      const { tile } = renderTreemap({ ranking: RANKING });

      expect(tile("Base").value).toBe(60);
      expect(tile("Arbitrum").value).toBe(30);
    });

    it("should give each tile the color of its rollup", () => {
      const { tile } = renderTreemap({ ranking: RANKING });

      expect(tile("Base").itemStyle.color).toBe(
        ROLLUP_DEFINITIONS.base.color.light
      );
      expect(tile("Arbitrum").itemStyle.color).toBe(
        ROLLUP_DEFINITIONS.arbitrum.color.light
      );
    });

    it("should show the name and the share in the label of a tile", () => {
      const { option, tile } = renderTreemap({ ranking: RANKING });

      expect(option?.series[0].label.formatter({ data: tile("Base") })).toBe(
        "Base\n60%"
      );
    });

    it("should show the name, the blobs and the share in the tooltip", () => {
      const { option, tile } = renderTreemap({ ranking: RANKING });
      const tooltip = option?.tooltip.formatter({ data: tile("Arbitrum") });

      expect(tooltip).toContain("Arbitrum");
      expect(tooltip).toContain("30 blobs");
      expect(tooltip).toContain("30%");
      expect(tooltip).not.toContain("Senders with no rollup label");
    });

    it("should show no tooltip for an area that is not a tile", () => {
      const { option } = renderTreemap({ ranking: RANKING });

      expect(option?.tooltip.formatter({})).toBe("");
    });

    it("should give the same data as text", () => {
      const { container } = renderTreemap({ ranking: RANKING });
      const items = [...container.querySelectorAll("figcaption li")].map(
        (item) => item.textContent
      );

      expect(container.querySelector('[role="img"]')).not.toBeNull();
      expect(items).toEqual([
        "Base: 60 blobs, 60%",
        "Arbitrum: 30 blobs, 30%",
        "Other: 10 blobs, 10% (Senders with no rollup label)",
      ]);
    });
  });

  describe("when senders with no rollup label have blobs", () => {
    it("should add a grey Other tile after the rollups", () => {
      const { tiles } = renderTreemap({ ranking: RANKING });
      const lastTile = tiles[tiles.length - 1];

      expect(tiles).toHaveLength(3);
      expect(lastTile?.name).toBe("Other");
      expect(lastTile?.value).toBe(10);
      expect(lastTile?.itemStyle.color).toBe(CATEGORY_COLORS.other.light);
    });

    it("should explain the Other tile in its tooltip", () => {
      const { option, tile } = renderTreemap({ ranking: RANKING });
      const tooltip = option?.tooltip.formatter({ data: tile("Other") });

      expect(tooltip).toContain("10 blobs");
      expect(tooltip).toContain("10%");
      expect(tooltip).toContain("Senders with no rollup label");
    });
  });

  describe("when senders with no rollup label have no blobs", () => {
    it("should add no Other tile", () => {
      const { tiles } = renderTreemap({
        ranking: ranking({
          items: [rankingItem({ rollup: "base", metrics: { totalBlobs: 60 } })],
          totals: { totalBlobs: 60 },
        }),
      });

      expect(tiles.map(({ name }) => name)).toEqual(["Base"]);
    });
  });

  describe("when the ranking has more rollups than its rows", () => {
    it("should add one tile for the rollups that are not in the rows", () => {
      const { tile } = renderTreemap({
        ranking: ranking({
          items: [rankingItem({ rollup: "base", metrics: { totalBlobs: 60 } })],
          totals: { totalBlobs: 100 },
          other: { totalBlobs: 10 },
        }),
      });

      expect(tile("More rollups").value).toBe(30);
    });
  });

  describe("when a tile has a very small share", () => {
    it("should hide the label of that tile", () => {
      const { tile } = renderTreemap({
        ranking: ranking({
          items: [
            rankingItem({ rollup: "base", metrics: { totalBlobs: 999 } }),
            rankingItem({ rollup: "arbitrum", metrics: { totalBlobs: 1 } }),
          ],
          totals: { totalBlobs: 1000 },
        }),
      });

      expect(tile("Base").label.show).toBe(true);
      expect(tile("Arbitrum").label.show).toBe(false);
    });
  });

  describe("when the entity is address", () => {
    const SENDER_A = "0x5050f69a9786f081509234f1a7f4684b5e5b76c9";
    const SENDER_B = "0x6887246668a3b87f54deb3b94ba47a6f63f32985";
    // The network has 100 blobs. The senders with no rollup label have 30:
    // 15, 10, and 5 that are not in the rows.
    const ADDRESS_RANKING = ranking({
      items: [
        rankingItem({
          rollup: null,
          address: SENDER_A,
          metrics: { totalBlobs: 15 },
        }),
        rankingItem({
          rollup: null,
          address: SENDER_B,
          metrics: { totalBlobs: 10 },
        }),
      ],
      totals: { totalBlobs: 100 },
      other: { totalBlobs: 30 },
    });

    it("should give each sender a tile with its short address and its blobs", () => {
      const { tiles } = renderTreemap({
        ranking: ADDRESS_RANKING,
        entity: "address",
      });

      expect(tiles.slice(0, 2).map((t) => [t.name, t.value])).toEqual([
        ["0x5050F6…5b76C9", 15],
        ["0x688724…F32985", 10],
      ]);
    });

    it("should add one tile for the senders that are not in the rows", () => {
      const { tile } = renderTreemap({
        ranking: ADDRESS_RANKING,
        entity: "address",
      });

      expect(tile("More senders").value).toBe(5);
    });

    it("should add no tile for the rollups", () => {
      const { tiles } = renderTreemap({
        ranking: ADDRESS_RANKING,
        entity: "address",
      });

      expect(tiles.map((t) => t.name)).toEqual([
        "0x5050F6…5b76C9",
        "0x688724…F32985",
        "More senders",
      ]);
    });

    it("should keep the share of a tile as a part of the network total", () => {
      const { option, tile } = renderTreemap({
        ranking: ADDRESS_RANKING,
        entity: "address",
      });

      expect(
        option?.tooltip.formatter({ data: tile("0x5050F6…5b76C9") })
      ).toContain("15%");
    });
  });

  describe("when the theme is dark", () => {
    it("should use the dark colors", () => {
      theme.mode = "dark";

      const { tile } = renderTreemap({ ranking: RANKING });

      expect(tile("Base").itemStyle.color).toBe(
        ROLLUP_DEFINITIONS.base.color.dark
      );
      expect(tile("Other").itemStyle.color).toBe(CATEGORY_COLORS.other.dark);
    });
  });

  describe("when the ranking loads", () => {
    it("should show a placeholder and no chart", () => {
      const { container, option } = renderTreemap({ isLoading: true });

      expect(container.querySelector('[role="status"]')).not.toBeNull();
      expect(option).toBeUndefined();
    });
  });

  describe("when the window has no blobs", () => {
    it("should show the empty state and no chart", () => {
      const { container, option } = renderTreemap({ ranking: ranking() });

      expect(container.textContent).toBe("No activity in this window");
      expect(option).toBeUndefined();
    });
  });
});

import type { FC } from "react";
import { useMemo } from "react";
import cn from "classnames";
import type { EChartsOption } from "echarts";
import ReactEChartsCore from "echarts-for-react/lib/core";
import { useTheme } from "next-themes";

import {
  DEFAULT_SERIES_COLOR,
  getDimensionColor,
} from "~/components/Charts/ChartBase/helpers/series";
import { getContentRevealProps } from "~/components/ContentReveal";
import { EmptyState } from "~/components/EmptyState";
import { Skeleton } from "~/components/Skeleton";
import { CATEGORY_COLORS } from "~/defintions/categories";
import echarts from "~/echarts";
import type { ThemeMode } from "~/types";
import { capitalize, formatNumber, pluralize } from "~/utils";
import { formatSharePercentage, getRollupDefinition } from "./helpers";
import type { Ranking } from "./helpers";

export const OTHER_TILE_NAME = "Other";
export const OTHER_TILE_DESCRIPTION = "Senders with no rollup label";
export const MORE_ROLLUPS_TILE_NAME = "More rollups";

// A tile with a smaller share than this has no label: the label does not
// fit in the tile.
const MIN_LABEL_SHARE = 0.015;

const TILE_BORDER_COLOR: Record<ThemeMode, string> = {
  light: "#FFFFFF",
  dark: "#1C1A37",
};

export type BlobSpaceShareTile = {
  name: string;
  /** The number of blobs. Each blob uses the same blob gas. */
  value: number;
  /** The part of the blobs of the network, from 0 to 1. */
  share: number | null;
  color: string;
  /** A second line of the tooltip. */
  description?: string;
};

export type BlobSpaceShareTreemapProps = {
  /**
   * The rollup ranking by blobs of the window, with all its rollups. The
   * chart uses its rows, its totals and its "other" totals.
   */
  ranking?: Pick<Ranking, "items" | "totals" | "other">;
  isLoading?: boolean;
};

/** Returns white or black, the one that is easier to read on the color. */
function getLabelColor(backgroundColor: string) {
  const hex = backgroundColor.replace("#", "");

  if (!/^[0-9a-f]{6}$/i.test(hex)) {
    return "#FFFFFF";
  }

  const [r, g, b] = [0, 2, 4].map(
    (start) => parseInt(hex.slice(start, start + 2), 16) / 255
  ) as [number, number, number];
  // The perceived brightness of the color.
  const brightness = 0.299 * r + 0.587 * g + 0.114 * b;

  return brightness > 0.6 ? "#171717" : "#FFFFFF";
}

function buildTiles(
  { items, totals, other }: Pick<Ranking, "items" | "totals" | "other">,
  theme: ThemeMode
): BlobSpaceShareTile[] {
  const totalBlobs = totals.totalBlobs;
  const getShare = (blobs: number) =>
    totalBlobs > 0 ? blobs / totalBlobs : null;
  const tiles: BlobSpaceShareTile[] = [];
  let rollupBlobs = 0;

  for (const { rollup, metrics } of items) {
    if (!rollup || metrics.totalBlobs <= 0) {
      continue;
    }

    const rollupInfo = getRollupDefinition(rollup);

    rollupBlobs += metrics.totalBlobs;
    tiles.push({
      name: rollupInfo?.definition.name ?? capitalize(rollup),
      value: metrics.totalBlobs,
      share: getShare(metrics.totalBlobs),
      color:
        (rollupInfo &&
          getDimensionColor({ type: "rollup", name: rollupInfo.id }, theme)) ??
        DEFAULT_SERIES_COLOR,
    });
  }

  // The rollups that are not in the rows of the ranking, when the ranking
  // has more rollups than one page.
  const moreRollupBlobs = totalBlobs - other.totalBlobs - rollupBlobs;

  if (tiles.length > 0 && moreRollupBlobs > 0) {
    tiles.push({
      name: MORE_ROLLUPS_TILE_NAME,
      value: moreRollupBlobs,
      share: getShare(moreRollupBlobs),
      color: CATEGORY_COLORS.rollup[theme],
    });
  }

  if (other.totalBlobs > 0) {
    tiles.push({
      name: OTHER_TILE_NAME,
      value: other.totalBlobs,
      share: getShare(other.totalBlobs),
      color: CATEGORY_COLORS.other[theme],
      description: OTHER_TILE_DESCRIPTION,
    });
  }

  return tiles;
}

function formatBlobCount(blobs: number) {
  return `${formatNumber(blobs)} ${pluralize("blob", blobs)}`;
}

function formatTooltip({
  name,
  value,
  share,
  description,
}: BlobSpaceShareTile) {
  return [
    `<div style="font-weight:600">${name}</div>`,
    `<div>${formatBlobCount(value)} · ${formatSharePercentage(share)}</div>`,
    description ? `<div style="opacity:0.8">${description}</div>` : "",
  ].join("");
}

/** The parameters that ECharts gives to a formatter of the treemap. */
type TileParams = { data: { tile: BlobSpaceShareTile } };

function buildOption(
  tiles: BlobSpaceShareTile[],
  theme: ThemeMode
): EChartsOption {
  return {
    tooltip: {
      confine: true,
      backgroundColor: theme === "dark" ? "#2E2854" : "#FAFAFA",
      borderColor: theme === "dark" ? "#372779" : "#5D25D4",
      textStyle: {
        color: theme === "dark" ? "#FFFFFF" : "#171717",
        fontSize: 12,
      },
      formatter: (params) => {
        const { data } = params as unknown as TileParams;

        return formatTooltip(data.tile);
      },
    },
    series: [
      {
        type: "treemap",
        // The tiles fill the chart. The default size of a treemap is 80%
        // of the chart. The chart has no zoom and no levels.
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        roam: false,
        nodeClick: false,
        breadcrumb: { show: false },
        itemStyle: {
          borderColor: TILE_BORDER_COLOR[theme],
          borderWidth: 1,
          gapWidth: 2,
        },
        label: {
          show: true,
          fontSize: 12,
          lineHeight: 16,
          // ECharts cuts a label that is larger than its tile.
          overflow: "truncate",
          formatter: (params) => {
            const { tile } = (params as unknown as TileParams).data;

            return `${tile.name}\n${formatSharePercentage(tile.share)}`;
          },
        },
        data: tiles.map((tile) => ({
          name: tile.name,
          value: tile.value,
          // The tooltip and the label read the tile from the node.
          tile,
          itemStyle: { color: tile.color },
          label: {
            show: tile.share === null || tile.share >= MIN_LABEL_SHARE,
            color: getLabelColor(tile.color),
          },
        })),
      },
    ],
  };
}

/**
 * A treemap of the blob space share of the rollups in a rolling window. Each
 * tile is a rollup, with the color of the rollup. The area of a tile is the
 * number of blobs of the rollup. A grey tile shows the senders with no
 * rollup label.
 */
export const BlobSpaceShareTreemap: FC<BlobSpaceShareTreemapProps> = function ({
  ranking,
  isLoading = false,
}) {
  const { resolvedTheme } = useTheme();
  const theme = (resolvedTheme ?? "light") as ThemeMode;
  const tiles = useMemo(
    () => (ranking ? buildTiles(ranking, theme) : []),
    [ranking, theme]
  );
  const option = useMemo(() => buildOption(tiles, theme), [tiles, theme]);

  const reveal = getContentRevealProps();

  if (isLoading || !ranking) {
    return (
      <div
        role="status"
        aria-label="Loading the blob space share"
        className="h-64 w-full sm:h-80"
      >
        <Skeleton height="100%" borderRadius={6} />
      </div>
    );
  }

  if (!tiles.length) {
    return (
      <div className="h-64 sm:h-80">
        <EmptyState size="sm" description="No activity in this window" />
      </div>
    );
  }

  return (
    <figure className={cn("m-0", reveal.className)} style={reveal.style}>
      {/* The chart is an image for a screen reader. The list after it gives
          the same data as text. */}
      <div
        role="img"
        aria-label="Treemap of the blob space share of each rollup"
        className="h-64 w-full min-w-0 sm:h-80"
      >
        <ReactEChartsCore
          echarts={echarts}
          option={option}
          notMerge
          style={{ height: "100%", width: "100%" }}
        />
      </div>
      <figcaption className="sr-only">
        <ul>
          {tiles.map(({ name, value, share, description }) => (
            <li key={name}>
              {name}: {formatBlobCount(value)}, {formatSharePercentage(share)}
              {description ? ` (${description})` : ""}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
};

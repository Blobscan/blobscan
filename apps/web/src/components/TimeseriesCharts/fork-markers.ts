import type { Fork } from "@blobscan/chains";
import dayjs from "@blobscan/dayjs";

import type { TimeseriesGranularity } from "~/types";

/** A named point in time that a chart marks with a vertical line. */
export type ChartMarker = {
  label: string;
  date: Date;
};

/** A marker and the index of the period on the x-axis that contains it. */
export type PlacedChartMarker = ChartMarker & {
  index: number;
};

/** Returns the display name of a fork, for example "Pectra" or "BPO1". */
export function getForkLabel(forkName: string) {
  return forkName.startsWith("bpo")
    ? forkName.toUpperCase()
    : forkName.charAt(0).toUpperCase() + forkName.slice(1);
}

export function getForkMarkers(forks: readonly Fork[]): ChartMarker[] {
  return forks.map(({ forkName, activationDate }) => ({
    label: getForkLabel(forkName),
    date: activationDate,
  }));
}

/**
 * Returns each marker with the index of the period that contains it. Each
 * timestamp is the start of a period. A marker in the first period is left
 * out, because the first period is the start of the data and not a change.
 * A marker after the end of the last period is left out too.
 */
export function placeChartMarkers(
  markers: readonly ChartMarker[],
  timestamps: readonly Date[],
  granularity?: TimeseriesGranularity
): PlacedChartMarker[] {
  const lastTimestamp = timestamps[timestamps.length - 1];

  if (!lastTimestamp || !granularity) {
    return [];
  }

  const end = dayjs(lastTimestamp).add(1, granularity).valueOf();

  return markers.flatMap((marker) => {
    const time = marker.date.getTime();

    if (time >= end) {
      return [];
    }

    const index = timestamps.findLastIndex((t) => t.getTime() <= time);

    return index > 0 ? [{ ...marker, index }] : [];
  });
}

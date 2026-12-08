// The blob usage size ranges. Each range has a total metric, a derived share
// metric and a chart color. The total metric is the number of blobs in the
// range. The share metric is that number as a part of all the blobs. The
// colors are a sequential scale, from the smallest range (low intensity) to
// the largest range (high intensity).
// They come from `baseColors.primary` (350, 400, 600 and 700 in light mode;
// 700, 600, 400 and 300 in dark mode).
export const BLOB_USAGE_RANGES = [
  {
    label: "0-25%",
    totalMetric: "totalBlobsUsage0To25",
    shareMetric: "blobsUsage0To25Share",
    color: { light: "#C8AEFA", dark: "#5D25D4" },
  },
  {
    label: "25-50%",
    totalMetric: "totalBlobsUsage25To50",
    shareMetric: "blobsUsage25To50Share",
    color: { light: "#AE8CF5", dark: "#896EE1" },
  },
  {
    label: "50-75%",
    totalMetric: "totalBlobsUsage50To75",
    shareMetric: "blobsUsage50To75Share",
    color: { light: "#896EE1", dark: "#AE8CF5" },
  },
  {
    label: "75-100%",
    totalMetric: "totalBlobsUsage75To100",
    shareMetric: "blobsUsage75To100Share",
    color: { light: "#5D25D4", dark: "#E2CFFF" },
  },
] as const;

export const BLOB_USAGE_TOTAL_METRICS = BLOB_USAGE_RANGES.map(
  ({ totalMetric }) => totalMetric
);

export type BlobUsageRange = (typeof BLOB_USAGE_RANGES)[number];

// The derived share metric of each range: the number of blobs in the range
// divided by the number of all the blobs. The mapped type keeps the literal
// metric names. TypeScript does not check the cast, thus the map must make
// one entry for each range, as the type tells.
export const BLOB_USAGE_SHARE_METRICS = Object.fromEntries(
  BLOB_USAGE_RANGES.map(({ shareMetric, totalMetric }) => [
    shareMetric,
    { numerator: totalMetric, denominator: "totalBlobs" },
  ])
) as {
  [R in BlobUsageRange as R["shareMetric"]]: {
    numerator: R["totalMetric"];
    denominator: "totalBlobs";
  };
};

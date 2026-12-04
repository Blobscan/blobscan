// The blob space capacity of a period: the blob gas limit and the blob gas
// target. They are global-only metrics. The blob space utilization metrics
// use both.
export const BLOB_SPACE_CAPACITY_METRICS = [
  "totalBlobGasLimit",
  "totalBlobGasTarget",
] as const;

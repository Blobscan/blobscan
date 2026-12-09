import type { FC } from "react";

import { RollupBadge } from "~/components/Badges/RollupBadge";
import type { Status } from "~/components/Badges/StatusBadge";
import { StatusBadge } from "~/components/Badges/StatusBadge";
import type { Category, Rollup } from "~/types";
import {
  calculatePercentage,
  formatBytes,
  pluralize,
  shortenHash,
} from "~/utils";
import { PreviewField, formatPreviewAmount } from "./PreviewField";

type PreviewBlob = {
  size: number;
  usageSize: number;
};

export type TransactionRowPreviewProps = {
  hash: string;
  from: string;
  to: string;
  rollup?: Rollup | null;
  category?: Category | null;
  executionStatus?: Status | null;
  blobs: PreviewBlob[];
  blobGasBaseFee: bigint;
  blobGasMaxFee: bigint;
  blobGasPrice: bigint;
};

/**
 * The hover summary of a transaction row: one box for each blob, filled by
 * its usage, then the fees and the addresses.
 */
export const TransactionRowPreview: FC<TransactionRowPreviewProps> = function ({
  hash,
  from,
  to,
  rollup,
  category,
  executionStatus,
  blobs,
  blobGasBaseFee,
  blobGasMaxFee,
  blobGasPrice,
}) {
  const totalSize = blobs.reduce((acc, { size }) => acc + size, 0);
  const totalUsage = blobs.reduce((acc, { usageSize }) => acc + usageSize, 0);

  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="flex items-center gap-2">
        <span className="font-mono text-content-light dark:text-content-dark">
          {shortenHash(hash, 6)}
        </span>
        {category === "rollup" && rollup && (
          <RollupBadge rollup={rollup} size="xs" />
        )}
        {executionStatus && (
          <StatusBadge status={executionStatus} size="xs" className="ml-auto" />
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex gap-1" data-testid="blob-strip">
          {blobs.map(({ size, usageSize }, i) => (
            <div
              key={i}
              className="relative h-6 flex-1 overflow-hidden rounded bg-primary-200 dark:bg-coolGray-300"
            >
              <div
                className="absolute inset-y-0 left-0 bg-primary-500"
                style={{ width: `${calculatePercentage(usageSize, size)}%` }}
              />
            </div>
          ))}
        </div>
        <span className="text-xs">
          {blobs.length} {pluralize("blob", blobs.length)} ·{" "}
          {formatBytes(totalUsage, { unit: "KiB" })} used of{" "}
          {formatBytes(totalSize, { unit: "KiB" })}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <PreviewField label="Base fee">
          {formatPreviewAmount(blobGasBaseFee, "Gwei")}
        </PreviewField>
        <PreviewField label="Max fee">
          {formatPreviewAmount(blobGasMaxFee, "Gwei")}
        </PreviewField>
        <PreviewField label="Gas price">
          {formatPreviewAmount(blobGasPrice, "Gwei")}
        </PreviewField>
      </div>
      <div className="flex items-center gap-2 font-mono text-xs">
        <span>{shortenHash(from)}</span>
        <span aria-hidden="true">→</span>
        <span>{shortenHash(to)}</span>
      </div>
    </div>
  );
};

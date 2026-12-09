import type { FC } from "react";

import type { ChainBlobParams } from "@blobscan/chains";
import type { EtherUnit } from "@blobscan/eth-format";
import { ROLLUP_DEFINITIONS } from "@blobscan/rollups";

import { getBrandColorStyle } from "~/components/Badges/BrandBadge";
import type { Category, Rollup } from "~/types";
import { formatNumber, pluralize } from "~/utils";
import { PreviewField, formatPreviewAmount } from "./PreviewField";

type PreviewTransaction = {
  rollup?: Rollup | null;
  category?: Category | null;
  blobs: unknown[];
};

export type BlockRowPreviewProps = {
  number: number;
  slot: number;
  /** The age or the date of the block, already formatted. */
  time: string;
  transactions: PreviewTransaction[];
  blobParams: Pick<ChainBlobParams, "maxBlobsPerBlock" | "targetBlobsPerBlock">;
  blobGasBaseFee: bigint;
  blobGasPrice: bigint;
  etherUnit: EtherUnit;
};

type RollupSegment = {
  id: string;
  name: string;
  blobs: number;
  style?: ReturnType<typeof getBrandColorStyle>;
};

const OTHER_SEGMENT_ID = "other";

/** Counts the blobs of each rollup. Blobs of other senders go in "Other". */
function getRollupSegments(transactions: PreviewTransaction[]) {
  const segments = new Map<string, RollupSegment>();

  transactions.forEach(({ rollup, category, blobs }) => {
    const definition =
      category === "rollup" && rollup ? ROLLUP_DEFINITIONS[rollup] : undefined;
    const id = definition && rollup ? rollup : OTHER_SEGMENT_ID;
    const segment = segments.get(id) ?? {
      id,
      name: definition?.name ?? "Other",
      blobs: 0,
      style: definition ? getBrandColorStyle(definition.color) : undefined,
    };

    segment.blobs += blobs.length;
    segments.set(id, segment);
  });

  return [...segments.values()].sort((a, b) => b.blobs - a.blobs);
}

function getTargetLabel(blobCount: number, targetBlobs: number) {
  const difference = blobCount - targetBlobs;

  if (difference === 0) {
    return "at target";
  }

  return difference > 0
    ? `${difference} above target`
    : `${-difference} below target`;
}

function getSegmentClassName(segment: RollupSegment) {
  return segment.style
    ? "bg-[var(--brand-color-light)] dark:bg-[var(--brand-color-dark)]"
    : "bg-contentTertiary-light dark:bg-contentTertiary-dark";
}

/**
 * The hover summary of a block row: the blobs of each rollup, how full the
 * block is against the target and the maximum, and the fees.
 */
export const BlockRowPreview: FC<BlockRowPreviewProps> = function ({
  number,
  slot,
  time,
  transactions,
  blobParams,
  blobGasBaseFee,
  blobGasPrice,
  etherUnit,
}) {
  const { maxBlobsPerBlock, targetBlobsPerBlock } = blobParams;
  const segments = getRollupSegments(transactions);
  const blobCount = segments.reduce((acc, { blobs }) => acc + blobs, 0);
  const fill = Math.min((blobCount / maxBlobsPerBlock) * 100, 100);
  const targetPosition = (targetBlobsPerBlock / maxBlobsPerBlock) * 100;

  return (
    <div className="flex flex-col gap-3.5 text-sm">
      <div className="flex items-baseline gap-2.5">
        <span className="font-semibold tabular-nums text-content-light dark:text-content-dark">
          Block {formatNumber(number)}
        </span>
        <span className="text-xs">
          Slot {formatNumber(slot)} · {time}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[11px] uppercase tracking-[0.06em] text-contentTertiary-light dark:text-coolGray-600">
          Blobs by rollup
        </span>
        <div
          className="flex h-3 gap-0.5 overflow-hidden rounded-sm"
          data-testid="rollup-bar"
        >
          {segments.map((segment) => (
            <div
              key={segment.id}
              className={getSegmentClassName(segment)}
              style={{ ...segment.style, flex: `${segment.blobs} 1 0` }}
            />
          ))}
        </div>
        <ul className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs">
          {segments.map((segment) => (
            <li
              key={segment.id}
              className="inline-flex items-center gap-1.5"
              style={segment.style}
            >
              <span
                className={`h-2 w-2 rounded-sm ${getSegmentClassName(segment)}`}
              />
              {segment.name} {segment.blobs}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between gap-2">
          <span className="text-[11px] uppercase tracking-[0.06em] text-contentTertiary-light dark:text-coolGray-600">
            Capacity
          </span>
          <span className="text-xs">
            {blobCount} of {maxBlobsPerBlock}{" "}
            {pluralize("blob", maxBlobsPerBlock)} ·{" "}
            {getTargetLabel(blobCount, targetBlobsPerBlock)}
          </span>
        </div>
        <div className="relative h-2 rounded bg-primary-200 dark:bg-coolGray-300">
          <div
            className="h-full rounded bg-primary-500"
            style={{ width: `${fill}%` }}
          />
          <div
            title={`Target: ${targetBlobsPerBlock} blobs`}
            className="absolute -bottom-1 -top-1 w-0.5 bg-content-light dark:bg-content-dark"
            style={{ left: `${targetPosition}%` }}
          />
        </div>
        <span className="text-[11px] text-contentTertiary-light dark:text-coolGray-600">
          The mark is the target ({targetBlobsPerBlock})
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <PreviewField label="Txs">{transactions.length}</PreviewField>
        <PreviewField label="Blob fees">
          {formatPreviewAmount(blobGasBaseFee, etherUnit)}
        </PreviewField>
        <PreviewField label="Gas price">
          {formatPreviewAmount(blobGasPrice, etherUnit)}
        </PreviewField>
      </div>
    </div>
  );
};

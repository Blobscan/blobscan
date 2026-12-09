import type { FC, ReactNode } from "react";

import { prettyFormatWei } from "@blobscan/eth-format";
import type { EtherUnit } from "@blobscan/eth-format";

type PreviewFieldProps = {
  label: string;
  children: ReactNode;
};

/** A small uppercase label with its value under it. */
export const PreviewField: FC<PreviewFieldProps> = function ({
  label,
  children,
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[11px] uppercase tracking-[0.06em] text-contentTertiary-light dark:text-coolGray-600">
        {label}
      </span>
      <span className="truncate tabular-nums text-content-light dark:text-content-dark">
        {children}
      </span>
    </div>
  );
};

const MAX_FRACTION_DIGITS = 6;

/**
 * Formats a wei amount for a preview card, with at most 6 decimals. A
 * positive amount that rounds to 0 shows as "<0.000001", not as 0.
 */
export function formatPreviewAmount(weiAmount: bigint, unit: EtherUnit) {
  const formatted = prettyFormatWei(weiAmount, {
    toUnit: unit,
    numberFormatOpts: {
      notation: "standard",
      maximumFractionDigits: MAX_FRACTION_DIGITS,
    },
  });

  if (weiAmount > BigInt(0) && /^0 /.test(formatted)) {
    return `<0.${"0".repeat(MAX_FRACTION_DIGITS - 1)}1 ${unit}`;
  }

  return formatted;
}

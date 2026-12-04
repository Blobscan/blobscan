import type { FC } from "react";
import { formatEther } from "viem";

import type { FormatOptions } from "@blobscan/eth-format";
import { formatWei } from "@blobscan/eth-format";

import { formatEthFiatPrice, formatFullEthFiatPrice } from "~/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "../Tooltip";

type EtherDisplayProps = {
  weiAmount: bigint;
  usdAmount?: string;
  ethUsdPrice?: number | null;
  opts?: FormatOptions;
};

export const EtherDisplay: FC<EtherDisplayProps> = ({
  weiAmount,
  usdAmount,
  ethUsdPrice,
  opts = {},
}) => {
  const displayedUsdAmount =
    usdAmount ??
    (ethUsdPrice != null
      ? // Round to 12 significant digits to remove floating-point errors.
        Number(
          (Number(formatEther(weiAmount)) * ethUsdPrice).toPrecision(12)
        ).toString()
      : undefined);

  return (
    <div className="flex items-center justify-start gap-1 max-sm:flex-col max-sm:items-start max-sm:gap-0">
      {formatWei(weiAmount, { toUnit: "ether", ...opts })}
      {displayedUsdAmount != null && <UsdAmount amount={displayedUsdAmount} />}
    </div>
  );
};

const USD_AMOUNT_CLASS_NAME =
  "text-contentTertiary-light dark:text-contentTertiary-dark";

/**
 * Shows the rounded USD amount. When the rounded amount is not the full
 * amount, a tooltip shows the full amount, as FiatDisplay shows more
 * decimals on hover.
 */
const UsdAmount: FC<{ amount: string }> = ({ amount }) => {
  const roundedAmount = formatEthFiatPrice(amount);
  const fullAmount = formatFullEthFiatPrice(amount);

  if (roundedAmount === fullAmount) {
    return <span className={USD_AMOUNT_CLASS_NAME}>({roundedAmount})</span>;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" className={USD_AMOUNT_CLASS_NAME}>
          ({roundedAmount})
        </button>
      </TooltipTrigger>
      <TooltipContent>{fullAmount}</TooltipContent>
    </Tooltip>
  );
};

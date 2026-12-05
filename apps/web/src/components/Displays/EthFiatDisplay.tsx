import type { FC } from "react";

import { formatEthFiatPrice, formatFullEthFiatPrice } from "~/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "../Tooltip";

type EthFiatDisplayProps = {
  amount: number | string;
};

/**
 * Shows a USD amount that comes from an ETH amount, with the precision rule
 * of formatEthFiatPrice. When the rounded amount is not the full amount, a
 * tooltip shows the full amount, as FiatDisplay shows more decimals on hover.
 */
export const EthFiatDisplay: FC<EthFiatDisplayProps> = ({ amount }) => {
  // A number amount is often the result of a calculation. Round it to 12
  // significant digits to remove floating-point errors. A string amount
  // stays as it is.
  const normalizedAmount =
    typeof amount === "number" ? Number(amount.toPrecision(12)) : amount;
  const roundedAmount = formatEthFiatPrice(normalizedAmount);
  const fullAmount = formatFullEthFiatPrice(normalizedAmount);

  if (roundedAmount === fullAmount) {
    return <>{roundedAmount}</>;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button">{roundedAmount}</button>
      </TooltipTrigger>
      <TooltipContent>{fullAmount}</TooltipContent>
    </Tooltip>
  );
};

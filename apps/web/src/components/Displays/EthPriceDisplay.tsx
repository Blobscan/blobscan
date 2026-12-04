import type { FC } from "react";

import { normalizeTimestamp } from "~/utils/date";
import type { EthPriceMode } from "~/utils/eth-price-mode";
import { EthPriceModeToggle } from "../Toggles/EthPriceModeToggle";
import { FiatDisplay } from "./FiatDisplay";

type LatestEthPrice = { usdPrice: number; timestamp: Date | string };

type EthPriceDisplayProps = {
  blockEthUsdPrice: number;
  latestEthPrice: LatestEthPrice | null;
  mode: EthPriceMode;
  onModeChange: (mode: EthPriceMode) => void;
};

/**
 * Returns the tooltip text of the toggle. It tells which price the USD values
 * use and what a click does. In "current" mode, it also tells the age of the
 * current price.
 */
export function getEthPriceModeTooltip(
  mode: EthPriceMode,
  latestEthPrice: LatestEthPrice
) {
  if (mode === "current") {
    const updatedAt = normalizeTimestamp(latestEthPrice.timestamp).fromNow();

    return `USD values use the current ETH price, updated ${updatedAt}. Click to use the price at block time.`;
  }

  return "USD values use the ETH price at the time of this block. Click to use the current price.";
}

/**
 * Shows the ETH price that the USD values of the page use, and the toggle
 * that changes it. There is no toggle when there is no current price.
 */
export const EthPriceDisplay: FC<EthPriceDisplayProps> = ({
  blockEthUsdPrice,
  latestEthPrice,
  mode,
  onModeChange,
}) => {
  const price =
    mode === "current" && latestEthPrice
      ? latestEthPrice.usdPrice
      : blockEthUsdPrice;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FiatDisplay amount={price} />
      {latestEthPrice && (
        <EthPriceModeToggle
          mode={mode}
          onChange={onModeChange}
          tooltip={getEthPriceModeTooltip(mode, latestEthPrice)}
        />
      )}
    </div>
  );
};

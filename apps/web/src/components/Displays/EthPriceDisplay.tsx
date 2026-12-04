import type { FC } from "react";

import { normalizeTimestamp } from "~/utils/date";
import type { EthPriceMode } from "~/utils/eth-price-mode";
import { EthPriceModeToggle } from "../Toggles/EthPriceModeToggle";
import { FiatDisplay } from "./FiatDisplay";

type LatestEthPrice = { usdPrice: number; timestamp: Date | string };

// The ETH price is stored for each minute. Thus the tooltip shows no seconds.
const BLOCK_PRICE_TIME_FORMAT = "MMM D, YYYY h:mm A";

type EthPriceDisplayProps = {
  blockEthUsdPrice: number;
  blockTimestamp: Date | string;
  latestEthPrice: LatestEthPrice | null;
  mode: EthPriceMode;
  onModeChange: (mode: EthPriceMode) => void;
};

/**
 * Returns the tooltip text of the toggle: the time of the price that the USD
 * values use. The help text of the "ETH Price" field explains the field.
 */
export function getEthPriceModeTooltip(
  mode: EthPriceMode,
  {
    blockTimestamp,
    latestEthPrice,
  }: { blockTimestamp: Date | string; latestEthPrice: LatestEthPrice }
) {
  if (mode === "current") {
    return `Updated ${normalizeTimestamp(latestEthPrice.timestamp).fromNow()}`;
  }

  const priceTime = normalizeTimestamp(blockTimestamp)
    .startOf("minute")
    .format(BLOCK_PRICE_TIME_FORMAT);

  return `Price from ${priceTime}`;
}

/**
 * Shows the ETH price that the USD values of the page use, and the toggle
 * that changes it. There is no toggle when there is no current price.
 */
export const EthPriceDisplay: FC<EthPriceDisplayProps> = ({
  blockEthUsdPrice,
  blockTimestamp,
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
          tooltip={getEthPriceModeTooltip(mode, {
            blockTimestamp,
            latestEthPrice,
          })}
        />
      )}
    </div>
  );
};

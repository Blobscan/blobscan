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
 * Shows the ETH price that the USD values of the page use, and the toggle
 * that changes it. There is no toggle when there is no current price.
 *
 * The tooltip of the toggle tells when the price is from. The help text of
 * the "ETH Price" field explains the field.
 */
export const EthPriceDisplay: FC<EthPriceDisplayProps> = ({
  blockEthUsdPrice,
  blockTimestamp,
  latestEthPrice,
  mode,
  onModeChange,
}) => {
  const isCurrent = mode === "current" && latestEthPrice;
  const price = isCurrent ? latestEthPrice.usdPrice : blockEthUsdPrice;
  const tooltip = isCurrent
    ? `Updated ${normalizeTimestamp(latestEthPrice.timestamp).fromNow()}`
    : `Price from ${normalizeTimestamp(blockTimestamp)
        .startOf("minute")
        .format(BLOCK_PRICE_TIME_FORMAT)}`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FiatDisplay amount={price} />
      {latestEthPrice && (
        <EthPriceModeToggle
          mode={mode}
          onChange={onModeChange}
          tooltip={tooltip}
        />
      )}
    </div>
  );
};

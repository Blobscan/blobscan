import type { FC } from "react";

import { normalizeTimestamp } from "~/utils/date";
import type { EthPriceMode } from "~/utils/eth-price-mode";
import { EthPriceModeToggle } from "../Toggles/EthPriceModeToggle";
import { FiatDisplay } from "./FiatDisplay";

type EthPriceDisplayProps = {
  blockEthUsdPrice: number;
  latestEthPrice: { usdPrice: number; timestamp: Date | string } | null;
  mode: EthPriceMode;
  onModeChange: (mode: EthPriceMode) => void;
};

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
  const currentPrice = mode === "current" ? latestEthPrice : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FiatDisplay amount={currentPrice?.usdPrice ?? blockEthUsdPrice} />
      {currentPrice && (
        <span className="text-xs text-contentTertiary-light dark:text-contentTertiary-dark">
          · updated {normalizeTimestamp(currentPrice.timestamp).fromNow()}
        </span>
      )}
      {latestEthPrice && (
        <EthPriceModeToggle mode={mode} onChange={onModeChange} />
      )}
    </div>
  );
};

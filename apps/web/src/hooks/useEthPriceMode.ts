import { useState } from "react";

import type { EthPriceMode } from "~/utils/eth-price-mode";
import { getUsdDisplayProps } from "~/utils/eth-price-mode";
import { useAppState } from "~/providers/AppState";

/**
 * Keeps the ETH price mode of a details page.
 *
 * The mode stays "block-time" when the app state has no current price.
 */
export function useEthPriceMode(blockEthUsdPrice?: number | null) {
  const [selectedMode, setMode] = useState<EthPriceMode>("block-time");
  const { appState } = useAppState();
  const latestEthPrice = appState?.ethPrices.latest ?? null;
  const currentEthUsdPrice = latestEthPrice?.usdPrice ?? null;
  const mode: EthPriceMode =
    currentEthUsdPrice == null ? "block-time" : selectedMode;

  return {
    mode,
    setMode,
    latestEthPrice,
    /**
     * Returns the USD props for EtherDisplay. usdAmount is the USD amount
     * from the API, if there is one.
     */
    getUsdProps: (usdAmount?: string) =>
      getUsdDisplayProps({
        mode,
        blockEthUsdPrice,
        currentEthUsdPrice,
        usdAmount,
      }),
  };
}

import { useState } from "react";

import type { EthPriceMode } from "~/utils/eth-price-mode";
import {
  getUsdDisplayProps,
  resolveEthPriceMode,
} from "~/utils/eth-price-mode";
import { useAppState } from "~/providers/AppState";

/**
 * Keeps the ETH price mode of a details page.
 *
 * The mode is "block-time" when the app state or the block has no price.
 */
export function useEthPriceMode(blockEthUsdPrice?: number | null) {
  const [selectedMode, setMode] = useState<EthPriceMode>("block-time");
  const { appState } = useAppState();
  const latestEthPrice = appState?.ethPrices.latest ?? null;
  const currentEthUsdPrice = latestEthPrice?.usdPrice ?? null;
  const mode = resolveEthPriceMode({
    selectedMode,
    blockEthUsdPrice,
    currentEthUsdPrice,
  });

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

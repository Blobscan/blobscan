import { useState } from "react";

import {
  createUsdPropsGetter,
  resolveEthPriceMode,
} from "~/utils/eth-price-mode";
import type { EthPriceDisplayProps } from "~/components/Displays/EthPriceDisplay";
import type { EthPriceMode } from "~/components/Toggles";
import { useAppState } from "~/providers/AppState";

type UseEthPriceModeParams = {
  blockEthUsdPrice?: number | null;
  blockTimestamp?: Date | string;
};

/**
 * Keeps the ETH price mode of a details page.
 *
 * The mode is "block-time" when the app state or the block has no price.
 * ethPriceDisplayProps is null when the block has no price. Then the page
 * does not show the "ETH Price" row.
 */
export function useEthPriceMode({
  blockEthUsdPrice,
  blockTimestamp,
}: UseEthPriceModeParams) {
  const [selectedMode, setSelectedMode] = useState<EthPriceMode>("block-time");
  const { appState } = useAppState();
  const latestEthPrice = appState?.ethPrices.latest ?? null;
  const currentEthUsdPrice = latestEthPrice?.usdPrice ?? null;
  const mode = resolveEthPriceMode({
    selectedMode,
    blockEthUsdPrice,
    currentEthUsdPrice,
  });
  const ethPriceDisplayProps: EthPriceDisplayProps | null =
    blockEthUsdPrice && blockTimestamp
      ? {
          blockEthUsdPrice,
          blockTimestamp,
          latestEthPrice,
          mode,
          onModeChange: setSelectedMode,
        }
      : null;

  return {
    getUsdProps: createUsdPropsGetter({
      mode,
      blockEthUsdPrice,
      currentEthUsdPrice,
    }),
    ethPriceDisplayProps,
  };
}

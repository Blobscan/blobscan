import type { EthPriceMode } from "~/components/Toggles";

type EthPrices = {
  blockEthUsdPrice?: number | null;
  currentEthUsdPrice?: number | null;
};

/**
 * Returns the mode that the USD values of a page use.
 *
 * The result is "block-time" when the app state has no current price, or
 * when the block has no price. Without a block price, the page does not show
 * the toggle. The selected mode can stay "current" after the user goes to
 * an adjacent block, but the user cannot change it on that page.
 */
export function resolveEthPriceMode({
  selectedMode,
  blockEthUsdPrice,
  currentEthUsdPrice,
}: EthPrices & { selectedMode: EthPriceMode }): EthPriceMode {
  if (!blockEthUsdPrice || currentEthUsdPrice == null) {
    return "block-time";
  }

  return selectedMode;
}

export type UsdDisplayProps = {
  usdAmount?: string;
  ethUsdPrice?: number | null;
};

/**
 * Returns a function that gives the USD props for EtherDisplay. The argument
 * of that function is a USD amount that the API calculated with the price at
 * block time, if there is one.
 *
 * In "current" mode, EtherDisplay calculates the USD amount with the current
 * price, and it ignores the USD amount from the API. If there is no current
 * price, EtherDisplay shows the block-time values.
 */
export function createUsdPropsGetter({
  mode,
  blockEthUsdPrice,
  currentEthUsdPrice,
}: EthPrices & { mode: EthPriceMode }): (
  usdAmount?: string
) => UsdDisplayProps {
  if (mode === "current" && currentEthUsdPrice != null) {
    return () => ({ ethUsdPrice: currentEthUsdPrice });
  }

  return (usdAmount) => ({ usdAmount, ethUsdPrice: blockEthUsdPrice });
}

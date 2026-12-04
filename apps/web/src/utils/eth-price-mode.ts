/**
 * The ETH price that the USD values of a page use.
 * "block-time" is the price at the time of the block. "current" is the
 * latest indexed price.
 */
export type EthPriceMode = "block-time" | "current";

export const ETH_PRICE_MODES = ["block-time", "current"] as const;

export const ETH_PRICE_MODE_LABELS: Record<EthPriceMode, string> = {
  "block-time": "At block time",
  current: "Current",
};

type UsdDisplayPropsInput = {
  mode: EthPriceMode;
  blockEthUsdPrice?: number | null;
  currentEthUsdPrice?: number | null;
  /**
   * A USD amount that the API calculated with the price at block time.
   */
  usdAmount?: string;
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
}: {
  selectedMode: EthPriceMode;
  blockEthUsdPrice?: number | null;
  currentEthUsdPrice?: number | null;
}): EthPriceMode {
  if (!blockEthUsdPrice || currentEthUsdPrice == null) {
    return "block-time";
  }

  return selectedMode;
}

type UsdDisplayProps = {
  usdAmount?: string;
  ethUsdPrice?: number | null;
};

/**
 * Returns the USD props for EtherDisplay.
 *
 * In "current" mode, EtherDisplay calculates the USD amount with the current
 * price. The USD amount from the API is not used, because it uses the price
 * at block time. If there is no current price, the block-time values are
 * used.
 */
export function getUsdDisplayProps({
  mode,
  blockEthUsdPrice,
  currentEthUsdPrice,
  usdAmount,
}: UsdDisplayPropsInput): UsdDisplayProps {
  if (mode === "current" && currentEthUsdPrice != null) {
    return { ethUsdPrice: currentEthUsdPrice };
  }

  return { usdAmount, ethUsdPrice: blockEthUsdPrice };
}

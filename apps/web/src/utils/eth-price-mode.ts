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

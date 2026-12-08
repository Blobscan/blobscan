import type { FC } from "react";
import { useEffect, useState } from "react";

import { normalizeTimestamp } from "~/utils/date";
import type { EthPriceMode } from "~/components/Toggles";
import { EthPriceModeToggle } from "~/components/Toggles";
import { FiatDisplay } from "./FiatDisplay";

/**
 * The help text of the "ETH Price" field on the block and transaction pages.
 */
export const ETH_PRICE_FIELD_HELP =
  "The price of one ETH in USD that the USD values on this page use. Select the price at the time of this block or the current price.";

// The system keeps one ETH price for each minute, so the tooltip shows no
// seconds.
const BLOCK_PRICE_TIME_FORMAT = "MMM D, YYYY h:mm A";

// The interval to calculate the age of the current price again.
const PRICE_AGE_REFRESH_MS = 30_000;

type LatestEthPrice = { usdPrice: number; timestamp: Date | string };

export type EthPriceDisplayProps = {
  blockEthUsdPrice: number;
  blockTimestamp: Date | string;
  latestEthPrice: LatestEthPrice | null;
  mode: EthPriceMode;
  onModeChange: (mode: EthPriceMode) => void;
};

/**
 * Shows the age of a price, for example "Updated 2 minutes ago". The text
 * changes while the component is mounted. The tooltip mounts it only while
 * the tooltip is open.
 */
const PriceAge: FC<{ timestamp: Date | string }> = ({ timestamp }) => {
  const [, setNow] = useState(Date.now);

  useEffect(() => {
    const interval = setInterval(
      () => setNow(Date.now()),
      PRICE_AGE_REFRESH_MS
    );

    return () => clearInterval(interval);
  }, []);

  return <>Updated {normalizeTimestamp(timestamp).fromNow()}</>;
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
  const tooltip = isCurrent ? (
    <PriceAge timestamp={latestEthPrice.timestamp} />
  ) : (
    `Price from ${normalizeTimestamp(blockTimestamp)
      .startOf("minute")
      .format(BLOCK_PRICE_TIME_FORMAT)}`
  );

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

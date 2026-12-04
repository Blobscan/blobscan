import type { FC, ReactNode } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/Tooltip";
import { SlidingLabelToggle } from "./SlidingLabelToggle";

/**
 * The ETH price that the USD values of a page use.
 * "block-time" is the price at the time of the block. "current" is the
 * latest indexed price.
 */
export const ETH_PRICE_MODES = ["block-time", "current"] as const;

export type EthPriceMode = (typeof ETH_PRICE_MODES)[number];

export const ETH_PRICE_MODE_LABELS: Record<EthPriceMode, string> = {
  "block-time": "At block time",
  current: "Current",
};

// The text that a screen reader says for the button, by the mode that a
// click selects.
const ARIA_LABELS: Record<EthPriceMode, string> = {
  "block-time": "Show USD values with the ETH price at block time",
  current: "Show USD values with the current ETH price",
};

type EthPriceModeToggleProps = {
  mode: EthPriceMode;
  onChange: (mode: EthPriceMode) => void;
  /**
   * The content of the tooltip that shows when the pointer is on the toggle.
   */
  tooltip: ReactNode;
};

/**
 * A pill that shows the current ETH price mode. A click changes to the other
 * mode. It has the same animation and timing as the "inline" variant of
 * FeeUnitToggle. A tinted background shows that the pill is a control.
 */
export const EthPriceModeToggle: FC<EthPriceModeToggleProps> = ({
  mode,
  onChange,
  tooltip,
}) => (
  <Tooltip>
    <TooltipContent>{tooltip}</TooltipContent>
    <TooltipTrigger asChild>
      <SlidingLabelToggle
        options={ETH_PRICE_MODES}
        value={mode}
        labels={ETH_PRICE_MODE_LABELS}
        onChange={onChange}
        getAriaLabel={(nextMode) => ARIA_LABELS[nextMode]}
        waitForSlide
        className="inline-flex gap-1 rounded-full bg-primary-500/10 px-2 py-0.5 text-content-light hover:bg-primary-500/20 focus-visible:ring-2 focus-visible:ring-accent-light dark:bg-primary-500/20 dark:text-content-dark dark:hover:bg-primary-500/30 dark:focus-visible:ring-accent-dark"
        labelClassName="text-center"
        iconClassName="h-3 w-3"
      />
    </TooltipTrigger>
  </Tooltip>
);

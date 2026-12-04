import type { FC, ReactNode } from "react";
import { ArrowsRightLeftIcon } from "@heroicons/react/20/solid";
import classNames from "classnames";

import type { EthPriceMode } from "~/utils/eth-price-mode";
import { ETH_PRICE_MODES, ETH_PRICE_MODE_LABELS } from "~/utils/eth-price-mode";
import { Tooltip, TooltipContent, TooltipTrigger } from "../Tooltip";

type EthPriceModeToggleProps = {
  mode: EthPriceMode;
  onChange: (mode: EthPriceMode) => void;
  /**
   * The text of the tooltip that shows when the pointer is on the toggle.
   */
  tooltip?: ReactNode;
};

// The text that a screen reader says for the button, by the mode that a
// click selects.
const ARIA_LABELS: Record<EthPriceMode, string> = {
  "block-time": "Show USD values with the ETH price at block time",
  current: "Show USD values with the current ETH price",
};

function getOtherMode(mode: EthPriceMode): EthPriceMode {
  return mode === "current" ? "block-time" : "current";
}

/**
 * A pill that shows the current ETH price mode. A click changes to the other
 * mode. The label animation is the same as in the "inline" variant of
 * FeeUnitToggle. A tinted background shows that the pill is a control.
 */
export const EthPriceModeToggle: FC<EthPriceModeToggleProps> = ({
  mode,
  onChange,
  tooltip,
}) => {
  const otherMode = getOtherMode(mode);

  return (
    <Tooltip>
      {tooltip && <TooltipContent>{tooltip}</TooltipContent>}
      <TooltipTrigger
        onClick={() => onChange(otherMode)}
        aria-label={ARIA_LABELS[otherMode]}
        className="inline-flex items-center gap-1 rounded-full bg-primary-500/10 px-2 py-0.5 text-sm text-content-light transition-colors hover:bg-primary-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-light dark:bg-primary-500/20 dark:text-content-dark dark:hover:bg-primary-500/30 dark:focus-visible:ring-accent-dark"
      >
        {/* Both labels are in one grid cell, so the pill has the width of
        the longest one. The current label is in place, and the other one
        waits above or below it. */}
        <span className="grid overflow-hidden">
          {ETH_PRICE_MODES.map((m) => (
            <span
              key={m}
              aria-hidden={m !== mode}
              className={classNames(
                "col-start-1 row-start-1 text-center transition-all duration-300 ease-[cubic-bezier(0.4,1.4,0.6,1)] motion-reduce:transition-none",
                {
                  "translate-y-0 opacity-100": m === mode,
                  "-translate-y-full opacity-0":
                    m !== mode && m === "block-time",
                  "translate-y-full opacity-0": m !== mode && m === "current",
                }
              )}
            >
              {ETH_PRICE_MODE_LABELS[m]}
            </span>
          ))}
        </span>
        <ArrowsRightLeftIcon
          aria-hidden
          className={classNames(
            "h-3 w-3 transition-transform duration-300 motion-reduce:transition-none",
            { "rotate-180": mode === "current" }
          )}
        />
      </TooltipTrigger>
    </Tooltip>
  );
};

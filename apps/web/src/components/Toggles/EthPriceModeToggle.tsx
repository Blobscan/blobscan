import type { FC } from "react";
import { ArrowsRightLeftIcon } from "@heroicons/react/20/solid";
import classNames from "classnames";

import type { EthPriceMode } from "~/utils/eth-price-mode";
import { ETH_PRICE_MODES, ETH_PRICE_MODE_LABELS } from "~/utils/eth-price-mode";

type EthPriceModeToggleProps = {
  mode: EthPriceMode;
  onChange: (mode: EthPriceMode) => void;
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
 * mode. It has the same style as the "inline" variant of FeeUnitToggle.
 */
export const EthPriceModeToggle: FC<EthPriceModeToggleProps> = ({
  mode,
  onChange,
}) => {
  const otherMode = getOtherMode(mode);

  return (
    <button
      type="button"
      onClick={() => onChange(otherMode)}
      aria-label={ARIA_LABELS[otherMode]}
      className="-mx-1 inline-flex items-center gap-1 rounded-full px-1 py-0.5 text-sm text-icon-light transition-colors hover:text-iconHighlight-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-light dark:text-icon-dark dark:hover:text-iconHighlight-dark dark:focus-visible:ring-accent-dark"
    >
      {/* Both labels are in one grid cell, so the pill has the width of the
      longest one. The current label is in place, and the other one waits
      above or below it. */}
      <span className="grid overflow-hidden">
        {ETH_PRICE_MODES.map((m) => (
          <span
            key={m}
            aria-hidden={m !== mode}
            className={classNames(
              "col-start-1 row-start-1 text-center transition-all duration-300 ease-[cubic-bezier(0.4,1.4,0.6,1)] motion-reduce:transition-none",
              {
                "translate-y-0 opacity-100": m === mode,
                "-translate-y-full opacity-0": m !== mode && m === "block-time",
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
    </button>
  );
};

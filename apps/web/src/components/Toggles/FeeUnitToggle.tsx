import type { FC } from "react";

import type { z } from "@blobscan/zod";

import { feeUnitSchema } from "~/schemas/feeUnit";
import { SlideToggle } from "./SlideToggle";
import type { SlideToggleVariant } from "./SlideToggle";

export const FEE_UNITS = feeUnitSchema.options;

export type FeeUnit = z.infer<typeof feeUnitSchema>;

// The ETH label waits above the pill, and the USD label waits below it.
const TOGGLE_UNITS: readonly [FeeUnit, FeeUnit] = ["eth", "usd"];

/**
 * For each toggle variant, the function that gives the text of each unit.
 * etherUnit is the unit of the Ether values (e.g. "Gwei").
 */
const LABEL_BUILDERS: Record<
  SlideToggleVariant,
  (etherUnit?: string) => Record<FeeUnit, string>
> = {
  inline: (etherUnit) => ({ eth: etherUnit ?? "ETH", usd: "USD" }),
  control: (etherUnit) => ({
    eth: etherUnit && etherUnit !== "ETH" ? `Ether (${etherUnit})` : "Ether",
    usd: "USD",
  }),
};

type FeeUnitToggleProps = {
  unit: FeeUnit;
  onChange: (unit: FeeUnit) => void;
  /**
   * The unit of the Ether values, for example the unit of a chart axis
   * ("Gwei").
   */
  etherUnit?: string;
  /**
   * "inline" is a small pill for a chart header. "control" has the style of
   * the selects of a control bar.
   */
  variant?: SlideToggleVariant;
};

/**
 * A pill that shows the current unit. A click switches to the other unit.
 */
export const FeeUnitToggle: FC<FeeUnitToggleProps> = ({
  unit,
  onChange,
  etherUnit,
  variant = "inline",
}) => (
  <SlideToggle
    options={TOGGLE_UNITS}
    value={unit}
    onChange={onChange}
    labels={LABEL_BUILDERS[variant](etherUnit)}
    variant={variant}
  />
);

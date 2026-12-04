import type { FC } from "react";

import type { z } from "@blobscan/zod";

import { feeUnitSchema } from "~/schemas/feeUnit";
import { SlidingLabelToggle } from "./SlidingLabelToggle";

export const FEE_UNITS = feeUnitSchema.options;

export type FeeUnit = z.infer<typeof feeUnitSchema>;

// The ETH label waits above the pill, and the USD label waits below it.
const TOGGLE_UNITS: readonly [FeeUnit, FeeUnit] = ["eth", "usd"];

type FeeUnitToggleVariant = "inline" | "control";

type VariantStyle = {
  button: string;
  labelGrid: string;
  label: string;
  icon: string;
  /**
   * The text of each unit. etherUnit is the unit of the Ether values
   * (e.g. "Gwei").
   */
  getLabels: (etherUnit?: string) => Record<FeeUnit, string>;
  /**
   * Run onChange after the slide. This is necessary when the parent mounts
   * a new toggle when the unit changes (e.g. a new chart).
   */
  waitForSlide: boolean;
};

const VARIANT_STYLES: Record<FeeUnitToggleVariant, VariantStyle> = {
  inline: {
    button:
      "-mx-1 inline-flex gap-1 rounded-full px-1 py-0.5 text-icon-light hover:text-iconHighlight-light focus-visible:ring-2 focus-visible:ring-accent-light dark:text-icon-dark dark:hover:text-iconHighlight-dark dark:focus-visible:ring-accent-dark",
    labelGrid: "",
    label: "text-center",
    icon: "h-3 w-3",
    getLabels: (etherUnit) => ({ eth: etherUnit ?? "ETH", usd: "USD" }),
    waitForSlide: true,
  },
  control: {
    button:
      "group flex h-9 w-full justify-between gap-2 rounded-lg border border-transparent bg-controlBackground-light px-2 text-left shadow-md hover:border focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-white active:border-controlBorderHighlight-dark dark:bg-controlBackground-dark dark:hover:border-controlBorderHighlight-dark",
    labelGrid: "justify-items-start",
    label: "",
    icon: "h-4 w-4 shrink-0 text-icon-light group-hover:text-iconHighlight-light dark:text-icon-dark dark:group-hover:text-iconHighlight-dark",
    getLabels: (etherUnit) => ({
      eth: etherUnit && etherUnit !== "ETH" ? `Ether (${etherUnit})` : "Ether",
      usd: "USD",
    }),
    waitForSlide: false,
  },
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
  variant?: FeeUnitToggleVariant;
};

/**
 * A pill that shows the current unit. A click switches to the other unit.
 */
export const FeeUnitToggle: FC<FeeUnitToggleProps> = ({
  unit,
  onChange,
  etherUnit,
  variant = "inline",
}) => {
  const styles = VARIANT_STYLES[variant];
  const labels = styles.getLabels(etherUnit);

  return (
    <SlidingLabelToggle
      options={TOGGLE_UNITS}
      value={unit}
      labels={labels}
      onChange={onChange}
      getAriaLabel={(nextUnit) => `Show values in ${labels[nextUnit]}`}
      waitForSlide={styles.waitForSlide}
      className={styles.button}
      labelGridClassName={styles.labelGrid}
      labelClassName={styles.label}
      iconClassName={styles.icon}
    />
  );
};

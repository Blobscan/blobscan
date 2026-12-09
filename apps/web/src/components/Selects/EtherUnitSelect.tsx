import type { EtherUnit } from "@blobscan/eth-format";

import { ChartMetricSelect } from "./ChartMetricSelect";
import type { ChartMetricOption } from "./ChartMetricSelect";

/** The Ether units that a chart can show its values in. */
export const ETHER_UNIT_OPTIONS: readonly ChartMetricOption<EtherUnit>[] = [
  { value: "ether", label: "ETH", description: "Ether" },
  { value: "Gwei", label: "Gwei", description: "1 Gwei = 10⁻⁹ ETH" },
  { value: "wei", label: "wei", description: "1 wei = 10⁻¹⁸ ETH" },
];

export type EtherUnitSelectProps = {
  value: EtherUnit;
  onChange: (unit: EtherUnit) => void;
};

/**
 * A dropdown for a chart header that selects the Ether unit of the values of
 * the chart. The dropdown shows the unit, so the chart title does not.
 */
export function EtherUnitSelect({ value, onChange }: EtherUnitSelectProps) {
  return (
    <ChartMetricSelect
      options={ETHER_UNIT_OPTIONS}
      value={value}
      onChange={onChange}
      aria-label="Select the unit"
    />
  );
}

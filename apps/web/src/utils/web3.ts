import { getAddress } from "viem";

import {
  countIntegerDigits,
  findBestUnit,
  prettyFormatWei,
} from "@blobscan/eth-format";
import type { EtherUnit } from "@blobscan/eth-format";

// The number of decimals of Gwei and of ether, in wei.
const GWEI_DECIMALS = 9;
const ETHER_DECIMALS = 18;
// An amount shows in the next larger unit from 0.001 of that unit, so that
// an amount in wei or in Gwei has a maximum of 6 integer digits.
const UNIT_CHANGE_DECIMALS = 3;

/**
 * The unit that keeps an amount in wei short on a card or in a label: an
 * amount of one million wei or more shows in Gwei, and an amount of one
 * million Gwei or more shows in ether.
 */
export function findDisplayEthUnit(wei: number | bigint): EtherUnit {
  const digits = countIntegerDigits(wei);

  if (digits > ETHER_DECIMALS - UNIT_CHANGE_DECIMALS) {
    return "ether";
  }

  if (digits > GWEI_DECIMALS - UNIT_CHANGE_DECIMALS) {
    return "Gwei";
  }

  return "wei";
}

// The number of significant digits of an amount that is small in its unit.
const SMALL_AMOUNT_SIGNIFICANT_DIGITS = 3;

/**
 * The short text of an amount in wei, for a card or for a label, in the unit
 * of `findDisplayEthUnit`. An amount that is small in its unit shows its
 * first significant digits, for example "0.0897 Gwei". `numberFormatOpts`
 * applies to the other amounts.
 */
export function formatDisplayWei(
  wei: number | bigint,
  numberFormatOpts?: Intl.NumberFormatOptions
): { text: string; isSmallAmount: boolean } {
  const toUnit = findDisplayEthUnit(wei);
  // The best unit of the amount is a smaller unit.
  const isSmallAmount = toUnit !== findBestUnit(wei);

  return {
    text: prettyFormatWei(wei, {
      toUnit,
      numberFormatOpts: isSmallAmount
        ? {
            notation: "standard",
            maximumSignificantDigits: SMALL_AMOUNT_SIGNIFICANT_DIGITS,
          }
        : numberFormatOpts,
    }),
    isSmallAmount,
  };
}

const addressRegex = /^0x[a-fA-F0-9]{40}$/;

// This function gives the EIP-55 checksum form of an address. Use it only to show addresses.
// If the value is not a valid address, the function gives the value without a change.
export function toChecksumAddress(address: string): string {
  try {
    return getAddress(address.toLowerCase());
  } catch {
    return address;
  }
}

// This function shortens an Ethereum address by removing characters from the middle.
export function shortenHash(address: string, length = 4): string {
  return `0x${address.slice(2, length + 2)}…${address.slice(-length)}`;
}

export function getChainIdByName(chainName: string): number | undefined {
  switch (chainName) {
    case "mainnet":
      return 1;
    case "hoodi":
      return 560048;
    case "sepolia":
      return 11155111;
    case "gnosis":
      return 100;
    case "chiado":
      return 10200;
  }
}

export function isAddress(address: string) {
  return addressRegex.test(address) || address.toLowerCase() === address;
}

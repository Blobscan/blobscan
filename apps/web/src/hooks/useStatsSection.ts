import { useSectionParam } from "./useSectionParam";

export const STATS_SECTION_NAMES = [
  "blobs",
  "usage",
  "blocks",
  "transactions",
  "addresses",
  "gas",
  "fees",
  "price",
] as const;

export type StatsSection = (typeof STATS_SECTION_NAMES)[number];

const DEFAULT_SECTION: StatsSection = "blobs";

// The old names of the sections. The Blocks section replaced the Blob Space
// section.
const SECTION_ALIASES: Readonly<Record<string, StatsSection>> = {
  space: "blocks",
};

/**
 * The sections that the stats page shows. Only a network with an ETH price
 * shows the ETH price section.
 */
export function getAvailableStatsSections(hasEthPrice?: boolean) {
  return STATS_SECTION_NAMES.filter(
    (s) => s !== "price" || hasEthPrice === true
  );
}

/**
 * The selected section of the stats page, from the URL, and the sections
 * that the page shows. Only a network with an ETH price shows the ETH price
 * section. An unknown value, for example a section of the old page, selects
 * the first section. The old `space` value selects the Blocks section. The
 * URL always has the selected tab: with no tab, the URL gets `?tab=blobs`.
 */
export function useStatsSection(hasEthPrice?: boolean) {
  const sections = getAvailableStatsSections(hasEthPrice);

  return {
    ...useSectionParam(STATS_SECTION_NAMES, {
      defaultSection: DEFAULT_SECTION,
      available: sections,
      // The sections of the stats page are its top tabs.
      param: "tab",
      // The URL always shows the tab, also the first one.
      writeDefault: true,
      aliases: SECTION_ALIASES,
    }),
    sections,
  };
}

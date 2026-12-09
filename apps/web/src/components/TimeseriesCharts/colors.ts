// Shades of the primary color for the charts that show only global values.
// The values come from `baseColors.primary` in @blobscan/tailwind-config
// (tooling/tailwind/colors.ts). The main series uses the accent color of the
// theme (700 in light mode, 500 in dark mode). A second series has a very
// different intensity (350 in light mode, 700 in dark mode).
export const GLOBAL_MAIN_SERIES_COLOR = { light: "#5D25D4", dark: "#9A71F2" };
export const GLOBAL_SECONDARY_SERIES_COLOR = {
  light: "#C8AEFA",
  dark: "#5D25D4",
};

// The color of a line that must stand out from the primary color series
// (amber 600 in light mode, amber 400 in dark mode).
export const LINE_ACCENT_COLOR = { light: "#D97706", dark: "#FBBF24" };

// The color of a reference line that is not a value of the chart, for
// example the network value or a fork activation (neutral 400 in light mode).
export const REFERENCE_LINE_COLOR = { light: "#A3A3A3", dark: "#7D80AB" };

// The colors of the address flow. The new and the returning addresses are
// active, so their colors are two shades of green: a light one for the new
// addresses (green 300 in light mode, green 200 in dark mode) and a strong
// one for the returning addresses (green 600 in light mode, green 500 in dark
// mode). The churned addresses are lost, so their color is red (red 600 in
// light mode, red 400 in dark mode).
export const NEW_SERIES_COLOR = { light: "#86EFAC", dark: "#BBF7D0" };
export const RETURNING_SERIES_COLOR = { light: "#16A34A", dark: "#22C55E" };
export const CHURNED_SERIES_COLOR = { light: "#DC2626", dark: "#F87171" };

// The colors of the parts of a fee. They are the same as the fee
// distribution of a transaction (see TransactionFeeDistribution). The two
// parts of the execution fee are two shades of the primary color: 700/500
// for the execution base fee and 350/300 for the priority fee (light/dark
// mode). The blob fee is a different fee, so it has a different color:
// orange 500/400.
export const EXECUTION_BASE_FEE_COLOR = GLOBAL_MAIN_SERIES_COLOR;
export const PRIORITY_FEE_COLOR = { light: "#C8AEFA", dark: "#E2CFFF" };
export const BLOB_FEE_COLOR = { light: "#F97316", dark: "#FB923C" };

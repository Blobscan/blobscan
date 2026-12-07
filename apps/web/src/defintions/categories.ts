import type { Category } from "~/types";
import type { ResourceDefinition } from "~/types/definition";

export const CATEGORY_COLORS: Record<Category, ResourceDefinition["color"]> = {
  rollup: { light: "#8DC1A9", dark: "#8DC1A9" },
  other: { light: "#A4A8B3", dark: "#9CA5B8" },
};

/**
 * The labels of the categories. The category select shows its options in
 * this order, so keep the labels in alphabetical order.
 */
export const CATEGORY_LABELS: Record<Category, string> = {
  other: "Other",
  rollup: "Rollup",
};

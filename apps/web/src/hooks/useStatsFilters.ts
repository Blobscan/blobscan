import { useMemo } from "react";

import { categoriesParamSchema, rollupsSchema } from "~/schemas/filters";
import type { Category, Rollup } from "~/types";
import { useUrlState } from "./useUrlState";

export type StatsFilters = {
  categories?: (Category | "all")[];
  rollups?: (Rollup | "all")[];
};

const filterParamsSchema = categoriesParamSchema.merge(rollupsSchema);

/**
 * Removes the rollups when the "rollup" category is selected. The "rollup"
 * category has the values of all the rollups, so the rollups must not count
 * again.
 */
export function withoutCoveredRollups(filters: StatsFilters): StatsFilters {
  const categories = filters.categories ?? [];
  const hasRollupCategory =
    categories.includes("all") || categories.includes("rollup");

  return hasRollupCategory ? { categories: filters.categories } : filters;
}

/**
 * The category and rollup filters of the stats page, from the URL. The cards
 * and the charts use the same filters, so they show the same totals.
 */
export function useStatsFilters() {
  const { state } = useUrlState(filterParamsSchema);
  const categories = state?.categories;
  const rollups = state?.rollups;
  const filters = useMemo(
    () => withoutCoveredRollups({ categories, rollups }),
    [categories, rollups]
  );

  return {
    filters,
    isFiltered: Boolean(filters.categories?.length || filters.rollups?.length),
  };
}

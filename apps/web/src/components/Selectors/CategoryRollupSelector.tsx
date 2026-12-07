import { useMemo } from "react";

import { ROLLUP_DEFINITIONS } from "@blobscan/rollups";

import { CATEGORY_LABELS } from "~/defintions/categories";
import { useRollupRegistry } from "~/hooks/useRollupRegistry";
import type { Category, Rollup } from "~/types";
import { CategoryBadge } from "../Badges/CategoryBadge";
import { RollupBadge } from "../Badges/RollupBadge";
import { Combobox } from "../Selects";
import type { SelectOption } from "../Selects";

export type CategorySelectorOption = SelectOption<Category>;

export type RollupSelectorOption = SelectOption<Rollup>;

type CategoryOrRollupOption = SelectOption<Category | Rollup>;

export interface CategoryRollupSelection {
  category: CategorySelectorOption | null;
  rollups: RollupSelectorOption[];
}

export const CATEGORY_OPTIONS: CategorySelectorOption[] = (
  Object.keys(CATEGORY_LABELS) as Category[]
).map((category) => ({
  value: category,
  label: <CategoryBadge category={category} size="sm" />,
  searchText: CATEGORY_LABELS[category],
  group: "Categories",
}));

export const ROLLUP_OPTIONS: RollupSelectorOption[] = Object.entries(
  ROLLUP_DEFINITIONS
).map(([id, definition]) => ({
  value: id as Rollup,
  label: <RollupBadge rollup={id as Rollup} size="sm" />,
  searchText: definition.name,
  group: "Rollups",
}));

function isCategoryOption(
  option: CategoryOrRollupOption
): option is CategorySelectorOption {
  return CATEGORY_OPTIONS.includes(option as CategorySelectorOption);
}

export interface CategoryRollupSelectorProps {
  category: CategorySelectorOption | null;
  rollups: RollupSelectorOption[] | null;
  disabled?: boolean;

  onChange(selection: CategoryRollupSelection): void;
}

/**
 * One combobox for the category and the rollups. The options panel shows
 * the categories first and then the rollups of the network. The search finds
 * options in the two groups. The user can select one category and any number
 * of rollups at the same time. A new category replaces the selected category.
 */
export function CategoryRollupSelector({
  category,
  rollups,
  disabled,
  onChange,
}: CategoryRollupSelectorProps) {
  const rollupRegistry = useRollupRegistry();

  const options = useMemo<CategoryOrRollupOption[]>(() => {
    const networkRollupOptions = rollupRegistry
      ? ROLLUP_OPTIONS.filter((opt) =>
          rollupRegistry.hasRollup(
            opt.value.toUpperCase() as Parameters<
              typeof rollupRegistry.hasRollup
            >[0]
          )
        )
      : [];

    return [...CATEGORY_OPTIONS, ...networkRollupOptions];
  }, [rollupRegistry]);

  const selected = useMemo<CategoryOrRollupOption[]>(
    () => [...(category ? [category] : []), ...(rollups ?? [])],
    [category, rollups]
  );

  function handleChange(newSelected: CategoryOrRollupOption[] | null) {
    const selectedOptions = newSelected ?? [];
    const selectedCategories = selectedOptions.filter(isCategoryOption);

    onChange({
      // The combobox adds a new option at the end of the list.
      category: selectedCategories[selectedCategories.length - 1] ?? null,
      rollups: selectedOptions.filter(
        (option): option is RollupSelectorOption => !isCategoryOption(option)
      ),
    });
  }

  return (
    <Combobox<Category | Rollup, true, true>
      options={options}
      selected={selected}
      onChange={handleChange}
      disabled={disabled}
      placeholder="Category or rollup"
      multiple
      nullable
    />
  );
}

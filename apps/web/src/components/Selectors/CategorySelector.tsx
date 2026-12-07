import { CATEGORY_LABELS } from "~/defintions/categories";
import type { Category } from "~/types";
import { CategoryBadge } from "../Badges/CategoryBadge";
import { Combobox } from "../Selects";
import type { ComboboxProps, SelectOption, TMultiple } from "../Selects";

export type CategorySelectorOption = SelectOption<Category>;

export type CategorySelectorProps<M extends TMultiple = false> = Omit<
  ComboboxProps<Category, M, true>,
  "options" | "nullable" | "placeholder"
>;

// The options are in the alphabetical order of their labels.
const CATEGORIES = (Object.keys(CATEGORY_LABELS) as Category[]).sort((a, b) =>
  CATEGORY_LABELS[a].localeCompare(CATEGORY_LABELS[b])
);

export const CATEGORY_OPTIONS: CategorySelectorOption[] = CATEGORIES.map(
  (category) => ({
    value: category,
    label: <CategoryBadge category={category} size="sm" />,
    searchText: CATEGORY_LABELS[category],
  })
);

export function CategorySelector<M extends TMultiple = false>(
  props: CategorySelectorProps<M>
) {
  // The width shows the "Category" placeholder and the selected badge with
  // the clear button in full.
  return (
    <div className="w-36 shrink-0">
      <Combobox
        {...props}
        options={CATEGORY_OPTIONS}
        placeholder="Category"
        nullable
      />
    </div>
  );
}

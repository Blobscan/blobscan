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

const CATEGORIES: Category[] = ["other", "rollup"];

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
  return (
    <Combobox
      {...props}
      options={CATEGORY_OPTIONS}
      placeholder="Category"
      nullable
    />
  );
}

import type { RankingCategory } from "~/schemas/rankings";
import { Listbox } from "../Selects";
import type { ListboxProps } from "../Selects";
import { CATEGORY_OPTIONS } from "./CategoryRollupSelector";
import type { CategorySelectorOption } from "./CategoryRollupSelector";

export function getRankingCategoryOption(
  category: RankingCategory
): CategorySelectorOption {
  // CATEGORY_OPTIONS has one option for each category.
  return CATEGORY_OPTIONS.find(
    ({ value }) => value === category
  ) as CategorySelectorOption;
}

export type RankingCategorySelectorProps = {
  selected: RankingCategory;
  onChange: (category: RankingCategory) => void;
} & Pick<ListboxProps<RankingCategory, false, false>, "disabled">;

/**
 * The selector of the category of the rankings. It has the category options
 * of the category and rollup filter of the app. A ranking shows one
 * category, so the user selects exactly one.
 */
export function RankingCategorySelector({
  selected,
  onChange,
  disabled,
}: RankingCategorySelectorProps) {
  return (
    <Listbox
      options={CATEGORY_OPTIONS}
      selected={getRankingCategoryOption(selected)}
      onChange={(option) => onChange(option.value)}
      disabled={disabled}
    />
  );
}

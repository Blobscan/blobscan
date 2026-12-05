import type { FC } from "react";

import { RollupSelector } from "../Selectors";
import { CategorySelector } from "../Selectors/CategorySelector";
import { ControlBarLayout } from "./ControlBarLayout";
import { useControlState } from "./useControlState";

/**
 * The category and rollup filters of the stats page. They apply to all the
 * sections. Apply writes them to the URL.
 */
export const StatsFilterBar: FC = function () {
  const { state, actions, apply, clear } = useControlState();

  return (
    <ControlBarLayout
      // The stats page does not use a sort order.
      onApply={() => apply({ sort: undefined })}
      onClear={clear}
      disableClear={!state.categories && !state.rollups?.length}
    >
      <div className="flex w-full min-w-0 flex-row gap-2 lg:max-w-xl">
        <div className="w-28 shrink-0">
          <CategorySelector
            selected={state.categories}
            onChange={actions.setCategory}
          />
        </div>
        <div className="min-w-0 flex-1 basis-0">
          <RollupSelector
            selected={state.rollups}
            onChange={actions.setRollups}
          />
        </div>
      </div>
    </ControlBarLayout>
  );
};

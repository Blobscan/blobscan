import type { FC } from "react";
import { ArrowDownIcon, ArrowUpIcon } from "@heroicons/react/20/solid";

import { pluralize } from "~/utils";
import { getRankMovement, NO_VALUE } from "./helpers";
import type { RankingItem } from "./helpers";

export type RankMovementProps = Pick<
  RankingItem,
  "rank" | "previousRank" | "isNew"
>;

/**
 * The rank movement of a ranked entity: the change of its position between
 * the previous rolling window and the current one. It shows nothing when the
 * entity has no rank in one of the two windows.
 */
export const RankMovement: FC<RankMovementProps> = function (props) {
  const movement = getRankMovement(props);

  if (!movement) {
    return null;
  }

  const { direction, positions } = movement;

  if (direction === "new") {
    return (
      <span
        role="img"
        aria-label="New in this window"
        className="rounded bg-primary-100 px-1 py-0.5 text-[10px] font-semibold uppercase leading-none text-primary-700 dark:bg-primary-800 dark:text-primary-300"
      >
        New
      </span>
    );
  }

  if (direction === "same") {
    return (
      <span
        role="img"
        aria-label="No change of position"
        className="text-contentTertiary-light dark:text-contentTertiary-dark"
      >
        {NO_VALUE}
      </span>
    );
  }

  const isUp = direction === "up";
  const ArrowIcon = isUp ? ArrowUpIcon : ArrowDownIcon;

  return (
    <span
      role="img"
      aria-label={`${isUp ? "Up" : "Down"} ${positions} ${pluralize(
        "position",
        positions
      )}`}
      className={`inline-flex items-center gap-0.5 tabular-nums ${
        isUp
          ? "text-positive-light dark:text-positive-dark"
          : "text-negative-light dark:text-negative-dark"
      }`}
    >
      <ArrowIcon aria-hidden="true" className="h-3 w-3" />
      {positions}
    </span>
  );
};

import { rankingTimeFrameSchema } from "~/schemas/rankings";
import type { RankingTimeFrame } from "~/schemas/rankings";
import { Listbox } from "../Selects";
import type { ListboxProps, SelectOption } from "../Selects";
import { getTimeFrameOption } from "./TimeFrameSelector";

export type RankingTimeFrameOption = SelectOption<RankingTimeFrame>;

// The labels are the same as the labels of the chart time frames.
export function getRankingTimeFrameOption(
  timeFrame: RankingTimeFrame
): RankingTimeFrameOption {
  return getTimeFrameOption(timeFrame) as RankingTimeFrameOption;
}

export const RANKING_TIME_FRAME_OPTIONS: RankingTimeFrameOption[] =
  rankingTimeFrameSchema.options.map(getRankingTimeFrameOption);

// The text of each rolling window, for a sentence.
export const RANKING_TIME_FRAME_NAMES: Record<RankingTimeFrame, string> = {
  "1d": "24 hours",
  "7d": "7 days",
  "30d": "30 days",
};

export type RankingTimeFrameSelectorProps = {
  selected: RankingTimeFrame;
  onChange: (timeFrame: RankingTimeFrame) => void;
} & Pick<ListboxProps<RankingTimeFrame, false, false>, "disabled">;

/**
 * The selector of the rolling window of the rankings. It has the look of the
 * time frame selector of the charts, with only the time frames that the
 * rankings have.
 */
export function RankingTimeFrameSelector({
  selected,
  onChange,
  disabled,
}: RankingTimeFrameSelectorProps) {
  return (
    <Listbox
      options={RANKING_TIME_FRAME_OPTIONS}
      selected={getRankingTimeFrameOption(selected)}
      onChange={(option) => onChange(option.value)}
      disabled={disabled}
    />
  );
}

import type { FC } from "react";
import { CalendarDaysIcon } from "@heroicons/react/24/outline";

import dayjs from "@blobscan/dayjs";

import { ContentReveal } from "~/components/ContentReveal";
import { Skeleton } from "~/components/Skeleton";
import type { Ranking } from "./helpers";

export type RankingWindowDatesProps = {
  /** The rolling window of a ranking. Undefined shows that it loads. */
  window?: Ranking["window"];
};

const IN_PROGRESS_TEXT: Record<Ranking["window"]["granularity"], string> = {
  hour: "The last hour is in progress, so its values are not complete.",
  day: "The last day is in progress, so its values are not complete.",
};

/**
 * Returns the text of the dates of the first and the last period of a
 * rolling window, in UTC, for example "Dec 1 – Dec 8, 2026". A window of
 * hours also shows only the dates.
 */
function formatRankingWindow({ start, periodStarts }: Ranking["window"]) {
  const first = dayjs.utc(start);
  // The last period is the current period.
  const last = dayjs.utc(periodStarts[periodStarts.length - 1] ?? start);
  const format = "MMM D";
  // The first date shows its year only when the window has two years.
  const firstYear = first.year() === last.year() ? "" : `, ${first.year()}`;

  return `${first.format(format)}${firstYear} – ${last.format(
    format
  )}, ${last.year()}`;
}

/**
 * The dates of the rolling window that the rankings of the page use. The
 * dates come from the API, so they agree with the data.
 */
export const RankingWindowDates: FC<RankingWindowDatesProps> = function ({
  window,
}) {
  return (
    <ContentReveal
      isLoading={!window}
      className="flex items-center gap-1.5 whitespace-nowrap text-sm text-contentSecondary-light dark:text-contentSecondary-dark"
    >
      <CalendarDaysIcon aria-hidden="true" className="h-4 w-4 shrink-0" />
      {window ? (
        <span title={IN_PROGRESS_TEXT[window.granularity]}>
          {formatRankingWindow(window)}{" "}
          <span className="text-contentTertiary-light dark:text-contentTertiary-dark">
            UTC
          </span>
        </span>
      ) : (
        <span role="status" aria-label="Loading the dates of the window">
          {/* The container of the skeleton is a flex container, so the
              skeleton is in the middle of the line. In the default
              container, the skeleton is on the baseline of the text, and
              it is then higher than the icon. */}
          <Skeleton
            width={150}
            size="sm"
            containerClassName="flex items-center"
          />
        </span>
      )}
    </ContentReveal>
  );
};

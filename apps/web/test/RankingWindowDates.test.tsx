// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";

import { RankingWindowDates } from "~/components/Rankings/RankingWindowDates";
import type { RankingWindowDatesProps } from "~/components/Rankings/RankingWindowDates";
import { renderInDocument } from "./helpers/render";

type Window = NonNullable<RankingWindowDatesProps["window"]>;

let unmount: (() => void) | undefined;

function renderDates(window?: Window) {
  const rendered = renderInDocument(<RankingWindowDates window={window} />);

  unmount = rendered.unmount;

  return {
    text: rendered.container.textContent,
    status: rendered.container.querySelector('[role="status"]'),
    title: rendered.container.querySelector("[title]")?.getAttribute("title"),
  };
}

function window_(
  granularity: Window["granularity"],
  start: string,
  lastPeriodStart: string
): Window {
  return {
    granularity,
    start: new Date(start),
    previousStart: new Date(start),
    periodStarts: [new Date(start), new Date(lastPeriodStart)],
  };
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("RankingWindowDates", () => {
  describe("when the window has days", () => {
    it("should show the first and the last day in UTC", () => {
      const { text } = renderDates(
        window_("day", "2026-12-01T00:00:00Z", "2026-12-08T00:00:00Z")
      );

      expect(text).toBe("Dec 1 – Dec 8, 2026 UTC");
    });

    it("should tell that the last day is in progress", () => {
      const { title } = renderDates(
        window_("day", "2026-12-01T00:00:00Z", "2026-12-08T00:00:00Z")
      );

      expect(title).toContain("The last day is in progress");
    });
  });

  describe("when the window has hours", () => {
    it("should show the first and the last hour in UTC", () => {
      const { text } = renderDates(
        window_("hour", "2026-12-07T07:00:00Z", "2026-12-08T07:00:00Z")
      );

      expect(text).toBe("Dec 7, 07:00 – Dec 8, 07:00, 2026 UTC");
    });
  });

  describe("when the window has two years", () => {
    it("should show the year of each date", () => {
      const { text } = renderDates(
        window_("day", "2026-12-08T00:00:00Z", "2027-01-07T00:00:00Z")
      );

      expect(text).toBe("Dec 8, 2026 – Jan 7, 2027 UTC");
    });
  });

  describe("when the window loads", () => {
    it("should show a skeleton and no dates", () => {
      const { status, text } = renderDates();

      expect(status).not.toBeNull();
      expect(text).not.toContain("UTC");
    });
  });
});

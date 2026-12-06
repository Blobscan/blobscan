import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import {
  formatAxisValue,
  formatBytesValue,
  formatTimeValue,
} from "~/components/Charts/ChartBase/helpers/formatters";

// A Monday, the start of a week in UTC. In New York, it is still Sunday.
const WEEK_START = new Date("2026-11-02T00:00:00.000Z");
const HOUR_START = new Date("2026-11-02T14:00:00.000Z");

const MIB = 1024 * 1024;

describe("formatTimeValue", () => {
  // A timezone west of UTC shows the local date of a period as the day
  // before.
  beforeAll(() => {
    vi.stubEnv("TZ", "America/New_York");
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it("should show the UTC date of a week", () => {
    expect(formatTimeValue(WEEK_START, false, "week")).toBe(
      "Week of Monday, November, 02 2026"
    );
    expect(formatTimeValue(WEEK_START, true, "week")).toBe("Nov 02");
  });

  it("should show the UTC date of a day", () => {
    expect(formatTimeValue(WEEK_START, false, "day")).toBe(
      "Monday, November, 02 2026"
    );
    expect(formatTimeValue(WEEK_START, true)).toBe("Nov 02");
  });

  it("should show the UTC time of an hour", () => {
    expect(formatTimeValue(HOUR_START, false, "hour")).toBe(
      "Monday, November, 02 2026, 14:00 UTC"
    );
    expect(formatTimeValue(HOUR_START, true, "hour")).toBe("Nov 02 14:00");
  });
});

describe("formatAxisValue", () => {
  describe("when the axis is a percentage axis", () => {
    const axis = { type: "average", unitType: "percentage" } as const;

    it("should show a ratio as a percentage", () => {
      expect(formatAxisValue(0.5234, axis)).toBe("52.34%");
    });

    it("should show one decimal place in compact mode", () => {
      expect(formatAxisValue(0.5234, axis, true)).toBe("52.3%");
    });
  });
});

describe("formatBytesValue", () => {
  const axis = { type: "count", unitType: "byte", unit: "B" } as const;

  it("should show the best unit when the axis has no display unit", () => {
    expect(formatBytesValue(917_504, axis)).toBe("896 KiB");
    expect(formatBytesValue(1.5 * MIB, axis, true)).toBe("1.5 MiB");
  });

  it("should not show a unit when the axis has a display unit", () => {
    expect(formatBytesValue(2 * MIB, { ...axis, displayUnit: "MiB" })).toBe(
      "2"
    );
  });
});

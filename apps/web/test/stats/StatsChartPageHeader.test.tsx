// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { StatsChartPageHeader } from "~/components/Tabs/StatsTabs/StatsChartPageHeader";
import type { StatsChartPageMenuItem } from "~/components/Tabs/StatsTabs/StatsChartPageHeader";
import { getMenuItems, openMenu } from "../helpers/menu";
import { renderInDocument } from "../helpers/render";

const SECTION_LINK = { label: "Fees", href: "/stats?tab=fees" };

const CHARTS: StatsChartPageMenuItem[] = [
  { label: "Fees", href: "/stats/fees", isCurrent: false },
  { label: "Total Fees", href: "/stats/total-fees", isCurrent: true },
  { label: "Avg. Fees", href: "/stats/avg-fees", isCurrent: false },
];

let unmount: (() => void) | undefined;

afterEach(() => {
  unmount?.();
  unmount = undefined;
  vi.unstubAllGlobals();
});

function renderHeader(charts = CHARTS) {
  const rendered = renderInDocument(
    <StatsChartPageHeader
      chartLabel="Total Fees"
      sectionLink={SECTION_LINK}
      charts={charts}
    />
  );

  unmount = rendered.unmount;

  return rendered.container;
}

function getMenuButton(container: HTMLElement) {
  return container.querySelector<HTMLButtonElement>(
    'button[aria-label="Fees Charts"]'
  );
}

function isChecked(item: HTMLElement) {
  return !item.querySelector("svg")?.classList.contains("invisible");
}

describe("StatsChartPageHeader", () => {
  describe("when the header renders", () => {
    it("should show the breadcrumb from Stats to the chart", () => {
      const nav = renderHeader().querySelector('nav[aria-label="Breadcrumb"]');

      expect(nav?.querySelector("a")?.textContent).toBe("Stats");
      expect(nav?.querySelector('[aria-current="page"]')?.textContent).toBe(
        "Total Fees"
      );
    });

    it("should link Stats to the section of the chart", () => {
      const stats = renderHeader().querySelector<HTMLAnchorElement>(
        'nav[aria-label="Breadcrumb"] a'
      );

      expect(stats?.getAttribute("href")).toBe("/stats?tab=fees");
    });

    it("should name the menu button after the section, with no visible text", () => {
      const button = getMenuButton(renderHeader());

      expect(button?.getAttribute("title")).toBe("Fees Charts");
      expect(button?.textContent).toBe("");
    });
  });

  describe("when the section has more than one chart", () => {
    it("should list the charts in their order when the user opens the menu", async () => {
      await openMenu(getMenuButton(renderHeader()));

      expect(
        getMenuItems().map((item) => [
          item.textContent,
          item.getAttribute("href"),
        ])
      ).toEqual([
        ["Fees", "/stats/fees"],
        ["Total Fees", "/stats/total-fees"],
        ["Avg. Fees", "/stats/avg-fees"],
      ]);
    });

    it("should mark only the current chart in the menu", async () => {
      await openMenu(getMenuButton(renderHeader()));

      const items = getMenuItems();

      expect(
        items
          .filter((item) => item.getAttribute("aria-current") === "page")
          .map((item) => item.textContent)
      ).toEqual(["Total Fees"]);
      expect(items.map(isChecked)).toEqual([false, true, false]);
    });
  });

  describe("when the section has one chart", () => {
    it("should not show the menu button", () => {
      const container = renderHeader([
        { label: "ETH Price", href: "/stats/eth-price", isCurrent: true },
      ]);

      expect(container.querySelector("button")).toBeNull();
    });
  });
});

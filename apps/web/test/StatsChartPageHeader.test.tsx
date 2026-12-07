// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { StatsChartPageHeader } from "../src/components/Tabs/StatsTabs/StatsChartPageHeader";
import type { StatsChartPageHeaderProps } from "../src/components/Tabs/StatsTabs/StatsChartPageHeader";

const SECTION = { label: "Fees", href: "/stats?tab=fees" };

const CHARTS: StatsChartPageHeaderProps["charts"] = [
  { label: "Fees", href: "/stats/fees" },
  { label: "Total Fees", href: "/stats/total-fees", isCurrent: true },
  { label: "Avg. Fees", href: "/stats/avg-fees" },
];

const container = document.createElement("div");
document.body.appendChild(container);
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

function renderHeader(charts = CHARTS) {
  act(() => {
    root.render(
      <StatsChartPageHeader
        title="Total Fees"
        section={SECTION}
        charts={charts}
      />
    );
  });
}

function getMenuButton() {
  return container.querySelector<HTMLButtonElement>(
    'button[aria-label="Other Fees Stats"]'
  );
}

async function openMenu() {
  const button = getMenuButton();

  if (!button) {
    throw new Error("No menu button");
  }

  await act(async () => {
    button.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, button: 0 })
    );
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

function getMenuLinks() {
  return Array.from(
    document.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]')
  );
}

describe("StatsChartPageHeader", () => {
  describe("when the header renders", () => {
    it("should show the breadcrumb from Stats to the chart", () => {
      renderHeader();

      const nav = container.querySelector('nav[aria-label="Breadcrumb"]');

      expect(nav?.querySelector("a")?.textContent).toBe("Stats");
      expect(nav?.querySelector('[aria-current="page"]')?.textContent).toBe(
        "Total Fees"
      );
    });

    it("should link Stats back to the section tab of the chart", () => {
      renderHeader();

      const stats = container.querySelector<HTMLAnchorElement>(
        'nav[aria-label="Breadcrumb"] a'
      );

      expect(stats?.getAttribute("href")).toBe("/stats?tab=fees");
    });

    it("should not put the title in the menu button", () => {
      renderHeader();

      expect(getMenuButton()?.textContent).toBe("");
    });
  });

  describe("when the section has more than one chart", () => {
    it("should list only the charts of the section when the user opens the menu", async () => {
      renderHeader();

      await openMenu();

      expect(
        getMenuLinks().map((link) => [
          link.textContent,
          link.getAttribute("href"),
        ])
      ).toEqual([
        ["Fees", "/stats/fees"],
        ["Total Fees", "/stats/total-fees"],
        ["Avg. Fees", "/stats/avg-fees"],
      ]);
    });

    it("should mark the current chart in the menu", async () => {
      renderHeader();

      await openMenu();

      const current = getMenuLinks().filter(
        (link) => link.getAttribute("aria-current") === "page"
      );

      expect(current.map((link) => link.textContent)).toEqual(["Total Fees"]);
    });
  });

  describe("when the section has one chart", () => {
    it("should not show the menu button", () => {
      renderHeader([
        { label: "ETH Price", href: "/stats/eth-price", isCurrent: true },
      ]);

      expect(getMenuButton()).toBeNull();
    });
  });
});

// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { NavigationMenus } from "~/components/NavigationMenus";

vi.mock("~/providers/Env", () => ({
  useEnv: () => ({ env: { PUBLIC_NETWORK_NAME: "mainnet" } }),
}));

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

afterAll(() => {
  container.remove();
});

function classes(element: Element | null | undefined) {
  return (element?.getAttribute("class") ?? "").split(/\s+/);
}

/** Moves the pointer on the menu with the label, or on the first menu. */
async function hoverMenu(label?: string) {
  act(() => {
    root.render(<NavigationMenus />);
  });

  const menuButton = [...container.querySelectorAll("button")].find(
    (button) => !label || button.textContent?.trim() === label
  );

  if (!menuButton) {
    throw new Error("No menu button");
  }

  await act(async () => {
    menuButton.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  const panelId = menuButton.getAttribute("aria-controls");
  const panel = panelId ? document.getElementById(panelId) : null;
  const card = panel?.firstElementChild;
  const links = [...(card?.querySelectorAll("a") ?? [])];

  return { card, links };
}

const hoverFirstMenu = () => hoverMenu();

describe("NavigationMenus", () => {
  describe("when the menus render", () => {
    it("should have no Stats link at the top level", () => {
      act(() => {
        root.render(<NavigationMenus />);
      });

      const topLevelLinks = [...container.querySelectorAll("a")].map((link) =>
        link.textContent?.trim()
      );

      expect(topLevelLinks).not.toContain("Stats");
    });
  });

  describe("when the user moves the pointer on the Analytics menu", () => {
    it("should show the links to the stats and the rankings", async () => {
      const { links } = await hoverMenu("Analytics");

      expect(
        links.map((link) => [
          link.textContent?.trim(),
          link.getAttribute("href"),
        ])
      ).toEqual([
        ["Stats", "/stats"],
        ["Rankings", "/rankings?category=rollup"],
      ]);
    });
  });

  describe("when the user moves the pointer on a menu", () => {
    it("should show the links in a popover card", async () => {
      const { card, links } = await hoverFirstMenu();

      expect(links.length).toBeGreaterThan(0);
      expect(classes(card)).toEqual(
        expect.arrayContaining([
          "border-t-[3px]",
          "border-t-accent-light",
          "bg-surface-light",
          "p-1",
        ])
      );
    });

    it("should use a neutral hover color on each link", async () => {
      const { links } = await hoverFirstMenu();

      expect(links.length).toBeGreaterThan(0);

      for (const link of links) {
        expect(classes(link)).toEqual(
          expect.arrayContaining(["hover:bg-black/5", "dark:hover:bg-white/10"])
        );
      }
    });

    it("should show an accent ring on the link that has the keyboard focus", async () => {
      const { links } = await hoverFirstMenu();

      expect(links.length).toBeGreaterThan(0);

      for (const link of links) {
        expect(classes(link)).toEqual(
          expect.arrayContaining([
            "focus-visible:ring-2",
            "focus-visible:ring-accent-light",
            "dark:focus-visible:ring-accent-dark",
          ])
        );
      }
    });
  });
});

// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import type {
  MetricsSectionCard,
  MetricsSectionCardLayout,
  MetricsSectionLayoutProps,
} from "~/components/Layouts/MetricsSectionLayout";

const { shown } = vi.hoisted(() => ({
  shown: { cards: [] as MetricCardProps[] },
}));

// The test reads the order of the cards and the props that each card gets.
vi.mock("~/components/Cards/MetricCard", () => ({
  MetricCard: (props: MetricCardProps) => {
    shown.cards.push(props);

    return <div data-card={props.name} />;
  },
}));

let container: HTMLDivElement;

function render(
  cards: MetricsSectionCard[],
  cardLayout?: MetricsSectionCardLayout,
  maxBarCardsPerLine?: MetricsSectionLayoutProps["maxBarCardsPerLine"]
) {
  container = document.createElement("div");
  const root = createRoot(container);

  act(() =>
    root.render(
      <MetricsSectionLayout
        cards={cards}
        cardLayout={cardLayout}
        maxBarCardsPerLine={maxBarCardsPerLine}
      >
        {null}
      </MetricsSectionLayout>
    )
  );
}

// The names of the cards before and after the line break, one list for each
// group.
function groups() {
  const result: string[][] = [[]];
  const cardList =
    container.querySelector("[data-card]")?.parentElement?.parentElement;

  for (const el of Array.from(cardList?.children ?? [])) {
    if (el.hasAttribute("data-row-break")) {
      result.push([]);
    }

    const name = el.querySelector("[data-card]")?.getAttribute("data-card");

    if (name) {
      result[result.length - 1]?.push(name);
    }
  }

  return result;
}

// The number of bar cards on the line of a bar card.
function lineSize(name: string) {
  return container
    .querySelector(`[data-card="${name}"]`)
    ?.parentElement?.getAttribute("data-line-size");
}

function bar(name: string): MetricsSectionCard {
  return { name, footer: <div /> };
}

beforeEach(() => {
  shown.cards = [];
});

describe("MetricsSectionLayout", () => {
  describe("when all the cards have a bar", () => {
    it("should put four cards on one line", () => {
      render([bar("A"), bar("B"), bar("C"), bar("D")]);

      expect(groups()).toEqual([["A", "B", "C", "D"]]);
      expect(["A", "B", "C", "D"].map(lineSize)).toEqual(["4", "4", "4", "4"]);
    });

    it("should start a new line after four cards", () => {
      render([bar("A"), bar("B"), bar("C"), bar("D"), bar("E")]);

      expect(groups()).toEqual([["A", "B", "C", "D"], ["E"]]);
      expect(lineSize("D")).toBe("4");
      expect(lineSize("E")).toBe("1");
    });
  });

  describe("when a line has a maximum of two cards with a bar", () => {
    it("should put four cards on two lines", () => {
      render([bar("A"), bar("B"), bar("C"), bar("D")], "fit", 2);

      expect(groups()).toEqual([
        ["A", "B"],
        ["C", "D"],
      ]);
      expect(["A", "B", "C", "D"].map(lineSize)).toEqual(["2", "2", "2", "2"]);
    });

    it("should start a new line for a card without a bar", () => {
      render([bar("A"), bar("B"), bar("C"), { name: "Value" }], "fit", 2);

      expect(groups()).toEqual([["A", "B"], ["C"], ["Value"]]);
    });
  });

  describe("when a line has a maximum of one card with a bar", () => {
    it("should put each card with a bar on its own line", () => {
      render([bar("A"), bar("B"), bar("C")], "fit", 1);

      expect(groups()).toEqual([["A"], ["B"], ["C"]]);
      expect(["A", "B", "C"].map(lineSize)).toEqual(["1", "1", "1"]);
    });
  });

  describe("when the cards do not go on one line", () => {
    const cards = [
      { name: "Value 1" },
      bar("Bar 1"),
      { name: "Value 2" },
      bar("Bar 2"),
      { name: "Value 3" },
    ];

    it("should show the cards with a bar first", () => {
      render(cards);

      expect(groups().flat()).toEqual([
        "Bar 1",
        "Bar 2",
        "Value 1",
        "Value 2",
        "Value 3",
      ]);
    });

    it("should start a new line for the cards without a bar", () => {
      render(cards);

      expect(groups()).toEqual([
        ["Bar 1", "Bar 2"],
        ["Value 1", "Value 2", "Value 3"],
      ]);
    });
  });

  describe("when the cards go on one line", () => {
    it("should keep the cards without a bar on the line of the bar card", () => {
      render([{ name: "Value 1" }, bar("Bar"), { name: "Value 2" }]);

      expect(groups()).toEqual([["Bar", "Value 1", "Value 2"]]);
    });

    it("should start a new line below the xl screen size when the cards are too wide for it", () => {
      render([bar("Bar"), { name: "Value 1" }, { name: "Value 2" }]);

      const lineBreak = container.querySelector("[data-row-break-below-xl]");

      expect(lineBreak?.className).toContain("xl:hidden");
      expect(
        lineBreak?.previousElementSibling?.hasAttribute("data-bar-card")
      ).toBe(true);
    });

    it("should not start a new line below the xl screen size when the cards are not too wide for it", () => {
      render([bar("Bar"), { name: "Value" }]);

      expect(container.querySelector("[data-row-break-below-xl]")).toBeNull();
    });
  });

  describe("when no card has a bar", () => {
    it("should not start a new line", () => {
      render([{ name: "A" }, { name: "B" }]);

      expect(groups()).toEqual([["A", "B"]]);
    });
  });

  describe("when the bar of a card has no data", () => {
    it("should keep the card with the bar cards", () => {
      render([
        { name: "A" },
        { name: "B" },
        { name: "C" },
        { name: "No data", hasBar: true },
      ]);

      expect(groups()).toEqual([["No data"], ["A", "B", "C"]]);
    });

    it("should not give the bar flag to the card", () => {
      render([{ name: "No data", hasBar: true }]);

      expect(shown.cards[0]).not.toHaveProperty("hasBar");
    });
  });

  describe("when the cards are in a grid", () => {
    it("should keep the order of the cards", () => {
      render([{ name: "A" }, bar("B")], "grid");

      expect(shown.cards.map((card) => card.name)).toEqual(["A", "B"]);
    });
  });
});

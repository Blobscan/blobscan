// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import type {
  MetricsSectionCard,
  MetricsSectionCardLayout,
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
  hasLargeBarCards?: boolean
) {
  container = document.createElement("div");
  const root = createRoot(container);

  act(() =>
    root.render(
      <MetricsSectionLayout
        cards={cards}
        cardLayout={cardLayout}
        hasLargeBarCards={hasLargeBarCards}
      >
        {null}
      </MetricsSectionLayout>
    )
  );
}

// The names of the cards before each row break, one list for each row.
function rows() {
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

// The class of the item around a card.
function cardClass(name: string) {
  return container.querySelector(`[data-card="${name}"]`)?.parentElement
    ?.className;
}

// The empty items after the cards that keep the last row from growing.
function fillers() {
  return container.querySelectorAll(
    '[aria-hidden="true"]:not([data-row-break])'
  );
}

beforeEach(() => {
  shown.cards = [];
});

describe("MetricsSectionLayout", () => {
  describe("when a card ends its row", () => {
    it("should start a new row after that card", () => {
      render([
        { name: "A" },
        { name: "B", endsRow: true },
        { name: "C" },
        { name: "D" },
      ]);

      expect(rows()).toEqual([
        ["A", "B"],
        ["C", "D"],
      ]);
    });

    it("should let each row fill the width", () => {
      render([{ name: "A", endsRow: true }, { name: "B" }]);

      expect(fillers()).toHaveLength(0);
    });

    it("should not give the option to the card", () => {
      render([{ name: "A", endsRow: true }]);

      expect(shown.cards[0]).not.toHaveProperty("endsRow");
    });
  });

  describe("when no card ends its row", () => {
    it("should not start a new row", () => {
      render([{ name: "A" }, { name: "B" }]);

      expect(rows()).toEqual([["A", "B"]]);
    });

    it("should keep the cards of the last row from growing", () => {
      render([{ name: "A" }, { name: "B" }]);

      expect(fillers().length).toBeGreaterThan(0);
    });
  });

  describe("when the cards with a bar are large", () => {
    const cards = [{ name: "Bar", footer: <div /> }, { name: "Value" }];

    it("should give the cards with a bar a larger width", () => {
      render(cards, undefined, true);

      expect(cardClass("Bar")).toContain("basis-72");
    });

    it("should give the other cards the usual width", () => {
      render(cards, undefined, true);

      expect(cardClass("Value")).toContain("basis-60");
    });
  });

  describe("when the cards with a bar are not large", () => {
    it("should give the cards with a bar the usual width", () => {
      render([{ name: "Bar", footer: <div /> }]);

      expect(cardClass("Bar")).toContain("basis-60");
    });
  });

  describe("when the cards are in a grid", () => {
    it("should not give the option to the card", () => {
      render([{ name: "A", endsRow: true }], "grid");

      expect(shown.cards[0]).not.toHaveProperty("endsRow");
    });
  });
});

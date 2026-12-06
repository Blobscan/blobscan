// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useStatsFilters } from "~/hooks/useStatsFilters";

const { router } = vi.hoisted(() => ({
  router: {
    isReady: true,
    pathname: "/stats",
    query: {} as Record<string, string>,
    push: vi.fn().mockResolvedValue(true),
  },
}));

vi.mock("next/compat/router", () => ({ useRouter: () => router }));

function renderFilters() {
  let result: ReturnType<typeof useStatsFilters> | undefined;

  function Harness() {
    result = useStatsFilters();

    return null;
  }

  const root = createRoot(document.createElement("div"));

  act(() => root.render(<Harness />));

  return result!;
}

beforeEach(() => {
  router.query = {};
});

describe("useStatsFilters", () => {
  describe("when the URL has no filter", () => {
    it("should not be filtered", () => {
      expect(renderFilters().isFiltered).toBe(false);
    });
  });

  describe("when the URL has a category and rollups", () => {
    it("should keep the category and the rollups", () => {
      router.query = { categories: "other", rollups: "base,arbitrum" };

      const { filters, isFiltered } = renderFilters();

      expect(filters).toEqual({
        categories: ["other"],
        rollups: ["base", "arbitrum"],
      });
      expect(isFiltered).toBe(true);
    });
  });

  describe.each(["rollup", "all"])(
    "when the URL has the %s category and rollups",
    (category) => {
      it("should remove the rollups, because the category has their values", () => {
        router.query = { categories: category, rollups: "base" };

        expect(renderFilters().filters).toEqual({ categories: [category] });
      });
    }
  );
});

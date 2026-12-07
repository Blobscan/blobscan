// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useControlState } from "~/components/ControlBars/useControlState";
import { getStaticPaths } from "~/pages/stats/[name]";

const { router } = vi.hoisted(() => ({
  router: {
    isReady: true,
    pathname: "/stats/[name]",
    query: {} as Record<string, string>,
    push: vi.fn().mockResolvedValue(true),
    replace: vi.fn().mockResolvedValue(true),
  },
}));

vi.mock("next/compat/router", () => ({ useRouter: () => router }));

function renderControlState() {
  let result: ReturnType<typeof useControlState> | undefined;

  function Harness() {
    result = useControlState();

    return null;
  }

  const root = createRoot(document.createElement("div"));

  act(() => root.render(<Harness />));

  return () => result!;
}

function getPushedQuery() {
  const [url] = router.push.mock.lastCall as [
    { query: Record<string, string> }
  ];

  return url.query;
}

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  router.pathname = "/stats/[name]";
  router.query = {};
});

describe("useControlState", () => {
  describe("when the filters are applied on a stats detail page", () => {
    it("should keep the stats page of the route in the URL", async () => {
      const { paths } = await getStaticPaths();
      const [routeParams] = paths.map((p) => p.params);

      router.query = { ...routeParams, timeFrame: "30d" };

      const controls = renderControlState();

      act(() => controls().actions.setTimeFrame("7d"));
      act(() => controls().apply());

      expect(getPushedQuery()).toMatchObject({
        ...routeParams,
        timeFrame: "7d",
      });
    });
  });

  describe("when the filters are applied on a paginated page", () => {
    it("should go back to the first page", () => {
      router.pathname = "/blobs";
      router.query = { page: "3" };

      const controls = renderControlState();

      act(() => controls().apply());

      expect(getPushedQuery()).not.toHaveProperty("page");
    });
  });
});

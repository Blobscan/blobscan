// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { z } from "@blobscan/zod";

import { useUrlState } from "~/hooks/useUrlState";
import { paginationParamsSchema } from "~/schemas/pagination";

const { router } = vi.hoisted(() => ({
  router: {
    isReady: true,
    pathname: "/stats",
    query: {} as Record<string, string | string[]>,
    push: vi.fn().mockResolvedValue(true),
    replace: vi.fn().mockResolvedValue(true),
  },
}));

vi.mock("next/compat/router", () => ({ useRouter: () => router }));

// The schema has the "page" param of the pagination. A route can also have a
// "page" segment, for example /stats/[page]. The param changes a value that is
// not a number to 1, so a segment that the schema reads does not cause an
// error. It gives an incorrect page.
const schema = z
  .object({ categories: z.string().optional() })
  .merge(paginationParamsSchema.pick({ page: true }));

function renderUrlState() {
  let result: ReturnType<typeof useUrlState<typeof schema>> | undefined;

  function Harness() {
    result = useUrlState(schema);

    return null;
  }

  const root = createRoot(document.createElement("div"));

  act(() => root.render(<Harness />));

  return () => result!;
}

beforeEach(() => {
  router.pathname = "/stats";
  router.query = {};
  router.push.mockClear();
  router.replace.mockClear();
});

describe("useUrlState", () => {
  describe("when the route has a segment with the name of a param", () => {
    beforeEach(() => {
      router.pathname = "/stats/[page]";
      router.query = { page: "total-blob-gas-used", categories: "other" };
    });

    it("should read the params of the URL without the segment", () => {
      const urlState = renderUrlState();

      expect(urlState().state).toEqual({ categories: "other" });
    });

    it("should keep the segment when it updates the URL", () => {
      const urlState = renderUrlState();

      act(() => urlState().updateState({ categories: "rollup" }));

      expect(router.push).toHaveBeenCalledWith(
        {
          pathname: "/stats/[page]",
          query: { page: "total-blob-gas-used", categories: "rollup" },
        },
        undefined,
        { shallow: true }
      );
    });

    it("should keep the segment when an update removes the param", () => {
      const urlState = renderUrlState();

      act(() => urlState().updateState({ page: undefined }));

      expect(router.push).toHaveBeenCalledWith(
        expect.objectContaining({
          query: { page: "total-blob-gas-used", categories: "other" },
        }),
        undefined,
        { shallow: true }
      );
    });
  });

  describe("when the route has a catch-all segment", () => {
    it("should keep all the parts of the segment when it updates the URL", () => {
      router.pathname = "/docs/[...slug]";
      router.query = { slug: ["guides", "api"], categories: "other" };

      const urlState = renderUrlState();

      act(() => urlState().updateState({ categories: "rollup" }));

      expect(router.push).toHaveBeenCalledWith(
        expect.objectContaining({
          query: { slug: ["guides", "api"], categories: "rollup" },
        }),
        undefined,
        { shallow: true }
      );
    });
  });

  describe("when the route has an optional catch-all segment that is not in the URL", () => {
    it("should not add the segment when it updates the URL", () => {
      router.pathname = "/docs/[[...slug]]";
      router.query = { categories: "other" };

      const urlState = renderUrlState();

      act(() => urlState().updateState({ categories: "rollup" }));

      expect(router.push).toHaveBeenCalledWith(
        expect.objectContaining({ query: { categories: "rollup" } }),
        undefined,
        { shallow: true }
      );
    });
  });

  describe("when the route has no segments", () => {
    beforeEach(() => {
      router.query = { page: "3", categories: "other" };
    });

    it("should read the page param of the URL", () => {
      const urlState = renderUrlState();

      expect(urlState().state).toEqual({ categories: "other", page: 3 });
    });

    it("should remove the page param when an update removes it", () => {
      const urlState = renderUrlState();

      act(() => urlState().updateState({ page: undefined }));

      expect(router.push).toHaveBeenCalledWith(
        expect.objectContaining({ query: { categories: "other" } }),
        undefined,
        { shallow: true }
      );
    });
  });

  describe("when the URL has a param that the schema does not know", () => {
    it("should keep it when it updates the URL", () => {
      router.query = { unit: "usd" };

      const urlState = renderUrlState();

      act(() => urlState().updateState({ categories: "other" }));

      expect(router.push).toHaveBeenCalledWith(
        expect.objectContaining({
          query: { unit: "usd", categories: "other" },
        }),
        undefined,
        { shallow: true }
      );
    });
  });
});

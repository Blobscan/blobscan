// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useStatsSection } from "~/hooks/useStatsSection";

const { router } = vi.hoisted(() => ({
  router: {
    isReady: true,
    pathname: "/stats",
    query: {} as Record<string, string>,
    push: vi.fn().mockResolvedValue(true),
  },
}));

vi.mock("next/compat/router", () => ({ useRouter: () => router }));

function renderSection(hasEthPrice?: boolean) {
  let result: ReturnType<typeof useStatsSection> | undefined;

  function Harness() {
    result = useStatsSection(hasEthPrice);

    return null;
  }

  const root = createRoot(document.createElement("div"));

  act(() => root.render(<Harness />));

  return result!;
}

beforeEach(() => {
  router.push.mockClear();
  router.query = {};
});

describe("useStatsSection", () => {
  describe("when the network has an ETH price", () => {
    it("should show the ETH price section", () => {
      expect(renderSection(true).sections).toContain("price");
    });
  });

  describe("when the network has no ETH price or it is not known yet", () => {
    it.each([false, undefined])(
      "should not show the ETH price section (%s)",
      (hasEthPrice) => {
        expect(renderSection(hasEthPrice).sections).not.toContain("price");
      }
    );
  });

  describe("when the URL has no section", () => {
    it("should select the blobs section", () => {
      expect(renderSection(true).section).toBe("blobs");
    });
  });

  describe("when the URL has a known section", () => {
    it("should select it", () => {
      router.query = { section: "fees" };

      expect(renderSection(true).section).toBe("fees");
    });
  });

  describe("when the URL has a section of the old page", () => {
    it("should select the blobs section and be ready", () => {
      router.query = { section: "network" };

      const { section, isReady } = renderSection(true);

      expect(section).toBe("blobs");
      expect(isReady).toBe(true);
    });
  });

  describe("when the URL has the ETH price section on a network without it", () => {
    it("should select the blobs section", () => {
      router.query = { section: "price" };

      expect(renderSection(false).section).toBe("blobs");
    });
  });

  describe("when the user selects the default section", () => {
    it("should remove the section from the URL", () => {
      router.query = { section: "fees", rollups: "base" };

      const { setSection } = renderSection(true);

      act(() => setSection("blobs"));

      expect(router.push).toHaveBeenCalledWith(
        { pathname: "/stats", query: { rollups: "base" } },
        undefined,
        { shallow: true }
      );
    });
  });
});

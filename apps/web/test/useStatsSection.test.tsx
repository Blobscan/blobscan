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
    replace: vi.fn().mockResolvedValue(true),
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
  router.replace.mockClear();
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

    it("should replace the URL with the blobs tab", () => {
      renderSection(true);

      expect(router.replace).toHaveBeenCalledWith(
        { pathname: "/stats", query: { tab: "blobs" } },
        undefined,
        { shallow: true }
      );
    });
  });

  describe("when the URL has a known section", () => {
    it("should select it", () => {
      router.query = { tab: "fees" };

      expect(renderSection(true).section).toBe("fees");
    });
  });

  describe("when the URL has a section of the old page", () => {
    it("should select the blobs section and be ready", () => {
      router.query = { tab: "network" };

      const { section, isReady } = renderSection(true);

      expect(section).toBe("blobs");
      expect(isReady).toBe(true);
    });
  });

  describe("when the URL has the old blob space section", () => {
    it("should select the blocks section", () => {
      router.query = { tab: "space" };

      expect(renderSection(true).section).toBe("blocks");
    });

    it("should replace the URL with the blocks tab and keep the other params", () => {
      router.query = { tab: "space", rollups: "base" };

      renderSection(true);

      expect(router.replace).toHaveBeenCalledTimes(1);
      expect(router.replace).toHaveBeenCalledWith(
        { pathname: "/stats", query: { rollups: "base", tab: "blocks" } },
        undefined,
        { shallow: true }
      );
    });
  });

  describe("when the URL has the ETH price section on a network without it", () => {
    it("should select the blobs section", () => {
      router.query = { tab: "price" };

      expect(renderSection(false).section).toBe("blobs");
    });
  });

  describe("when the URL has the ETH price section and the network is not known yet", () => {
    it("should keep the section in the URL", () => {
      router.query = { tab: "price" };

      renderSection(undefined);

      expect(router.replace).not.toHaveBeenCalled();
    });
  });

  describe("when the user selects the default section", () => {
    it("should write it to the URL", () => {
      router.query = { tab: "fees", rollups: "base" };

      const { setSection } = renderSection(true);

      act(() => setSection("blobs"));

      expect(router.push).toHaveBeenCalledWith(
        { pathname: "/stats", query: { rollups: "base", tab: "blobs" } },
        undefined,
        { shallow: true }
      );
    });
  });
});

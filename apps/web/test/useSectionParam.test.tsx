// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSectionParam } from "~/hooks/useSectionParam";

const { router } = vi.hoisted(() => ({
  router: {
    isReady: true,
    pathname: "/address/[address]",
    query: {} as Record<string, string>,
    push: vi.fn().mockResolvedValue(true),
    replace: vi.fn().mockResolvedValue(true),
  },
}));

vi.mock("next/compat/router", () => ({ useRouter: () => router }));

const SECTIONS = ["activity", "blobs", "fees"] as const;

type Section = (typeof SECTIONS)[number];

function renderHook(
  available?: readonly Section[],
  param?: "tab",
  writeDefault?: boolean
) {
  let result: ReturnType<typeof useSectionParam<Section>> | undefined;

  function Harness() {
    result = useSectionParam(SECTIONS, {
      defaultSection: "activity",
      available,
      param,
      writeDefault,
    });

    return null;
  }

  const root = createRoot(document.createElement("div"));

  act(() => root.render(<Harness />));

  return result!;
}

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  router.query = { address: "0x123", tab: "analytics" };
});

describe("useSectionParam", () => {
  describe("when the URL has no section", () => {
    it("should select the default section", () => {
      const { section, isReady } = renderHook();

      expect(section).toBe("activity");
      expect(isReady).toBe(true);
    });
  });

  describe("when the URL has a known section", () => {
    it("should select it", () => {
      router.query.section = "fees";

      expect(renderHook().section).toBe("fees");
    });
  });

  describe("when the URL has an unknown section", () => {
    it("should select the default section and be ready", () => {
      router.query.section = "foo";

      const { section, isReady } = renderHook();

      expect(section).toBe("activity");
      expect(isReady).toBe(true);
    });
  });

  describe("when the URL has a section that is not available", () => {
    it("should select the default section", () => {
      router.query.section = "fees";

      expect(renderHook(["activity", "blobs"]).section).toBe("activity");
    });
  });

  describe("when the user selects a section", () => {
    it("should write it to the URL and keep the other params", () => {
      const { setSection } = renderHook();

      act(() => setSection("blobs"));

      expect(router.push).toHaveBeenCalledWith(
        {
          pathname: "/address/[address]",
          query: { address: "0x123", tab: "analytics", section: "blobs" },
        },
        undefined,
        { shallow: true }
      );
    });
  });

  describe("when the page uses the tab param", () => {
    it("should read the section from it", () => {
      router.query = { tab: "fees", section: "blobs" };

      expect(renderHook(undefined, "tab").section).toBe("fees");
    });

    it("should write the section to it", () => {
      router.query = {};

      const { setSection } = renderHook(undefined, "tab");

      act(() => setSection("blobs"));

      expect(router.push).toHaveBeenCalledWith(
        { pathname: "/address/[address]", query: { tab: "blobs" } },
        undefined,
        { shallow: true }
      );
    });
  });

  describe("when the user selects the default section", () => {
    it("should remove the section from the URL", () => {
      router.query.section = "fees";

      const { setSection } = renderHook();

      act(() => setSection("activity"));

      expect(router.push).toHaveBeenCalledWith(
        {
          pathname: "/address/[address]",
          query: { address: "0x123", tab: "analytics" },
        },
        undefined,
        { shallow: true }
      );
    });
  });

  describe("when the URL has no section", () => {
    it("should not change the URL", () => {
      renderHook();

      expect(router.replace).not.toHaveBeenCalled();
    });
  });

  describe("when the page writes the default section and the URL has none", () => {
    it("should replace the URL with the default section", () => {
      renderHook(undefined, undefined, true);

      expect(router.replace).toHaveBeenCalledWith(
        {
          pathname: "/address/[address]",
          query: { address: "0x123", tab: "analytics", section: "activity" },
        },
        undefined,
        { shallow: true }
      );
      expect(router.push).not.toHaveBeenCalled();
    });
  });

  describe("when the page writes the default section and the URL has a section that is not available", () => {
    it("should not change the URL", () => {
      router.query.section = "fees";

      renderHook(["activity"], undefined, true);

      expect(router.replace).not.toHaveBeenCalled();
    });
  });

  describe("when the page writes the default section and the user selects it", () => {
    it("should write it to the URL", () => {
      router.query.section = "fees";

      const { setSection } = renderHook(undefined, undefined, true);

      act(() => setSection("activity"));

      expect(router.push).toHaveBeenCalledWith(
        {
          pathname: "/address/[address]",
          query: { address: "0x123", tab: "analytics", section: "activity" },
        },
        undefined,
        { shallow: true }
      );
    });
  });
});

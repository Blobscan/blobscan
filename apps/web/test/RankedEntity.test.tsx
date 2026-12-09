// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { RankedEntity } from "~/components/Rankings/RankedEntity";
import type { RankedEntityProps } from "~/components/Rankings/RankedEntity";
import { toChecksumAddress } from "~/utils";
import { renderInDocument } from "./helpers/render";

// The rollup icons are SVG files that the tests cannot load. An icon shows
// its title.
vi.mock("@blobscan/rollups/icons", () => ({
  rollupIcons: new Proxy(
    {},
    {
      get:
        () =>
        ({ title }: { title?: string }) =>
          <span data-testid="rollup-icon">{title}</span>,
    }
  ),
}));

const ADDRESS = "0x5050f69a9786f081509234f1a7f4684b5e5b76c9";

let unmount: (() => void) | undefined;

function renderEntity(props: RankedEntityProps) {
  const rendered = renderInDocument(<RankedEntity {...props} />);

  unmount = rendered.unmount;

  return {
    container: rendered.container,
    link: rendered.container.querySelector("a"),
    icon: rendered.container.querySelector('[data-testid="rollup-icon"]'),
  };
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("RankedEntity", () => {
  describe("when the entity is a rollup", () => {
    it("should show the icon and the name of the rollup, with no link", () => {
      const { container, icon, link } = renderEntity({
        entity: { type: "rollup", rollup: "arbitrum" },
      });

      expect(icon?.textContent).toBe("Arbitrum");
      expect(container.textContent).toContain("Arbitrum");
      expect(link).toBeNull();
    });

    it("should accept the identifier in upper case", () => {
      const { icon } = renderEntity({
        entity: { type: "rollup", rollup: "BASE" },
      });

      expect(icon?.textContent).toBe("Base");
    });
  });

  describe("when the app does not know the rollup", () => {
    it("should show the identifier with no icon", () => {
      const { container, icon } = renderEntity({
        entity: { type: "rollup", rollup: "newrollup" },
      });

      expect(container.textContent).toBe("Newrollup");
      expect(icon).toBeNull();
    });
  });

  describe("when the entity is a sender address", () => {
    it("should link to the address page", () => {
      const { link } = renderEntity({
        entity: { type: "address", address: ADDRESS, rollup: null },
      });

      expect(link?.getAttribute("href")).toBe(`/address/${ADDRESS}`);
    });

    it("should have a button that copies the checksum address", () => {
      const { container } = renderEntity({
        entity: { type: "address", address: ADDRESS, rollup: null },
      });

      expect(
        container.querySelector(`[title="${toChecksumAddress(ADDRESS)}"]`)
      ).not.toBeNull();
      expect(container.querySelector("button")).not.toBeNull();
    });

    it("should show at least 4 characters on each side of the ellipsis", () => {
      const { link } = renderEntity({
        entity: { type: "address", address: ADDRESS, rollup: null },
      });

      expect(link?.textContent).toBe("0x5050…76C9");
    });

    it("should show the rollup icon only if the address has a rollup label", () => {
      expect(
        renderEntity({
          entity: { type: "address", address: ADDRESS, rollup: null },
        }).icon
      ).toBeNull();

      unmount?.();

      expect(
        renderEntity({
          entity: { type: "address", address: ADDRESS, rollup: "base" },
        }).icon?.textContent
      ).toBe("Base");
    });
  });
});

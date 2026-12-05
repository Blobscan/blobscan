// @vitest-environment happy-dom
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EtherDisplay } from "../src/components/Displays/EtherDisplay";

const container = document.createElement("div");
document.body.appendChild(container);
let root: ReturnType<typeof createRoot> | undefined;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  vi.unstubAllGlobals();
});

function renderEtherDisplay(element: ReactElement) {
  root = createRoot(container);
  act(() => root?.render(element));
}

async function focusTooltip() {
  const trigger = container.querySelector("button");

  expect(trigger).not.toBeNull();
  await act(async () => trigger?.focus());

  return document.querySelector('[role="tooltip"]')?.textContent;
}

describe("EtherDisplay USD amounts", () => {
  it("should convert with the supplied historical ETH price", () => {
    expect(
      renderToStaticMarkup(
        <EtherDisplay weiAmount={1000000000000000000n} ethUsdPrice={3200} />
      )
    ).toContain("($3,200.00)");
  });
  it("should keep explicit USD amounts", () => {
    expect(
      renderToStaticMarkup(
        <EtherDisplay
          weiAmount={1000000000000000000n}
          ethUsdPrice={3200}
          usdAmount="7"
        />
      )
    ).toContain("($7.00)");
  });
  it("should omit missing prices and keep zero values", () => {
    expect(renderToStaticMarkup(<EtherDisplay weiAmount={0n} />)).not.toContain(
      "$"
    );
    expect(
      renderToStaticMarkup(<EtherDisplay weiAmount={0n} ethUsdPrice={3200} />)
    ).toContain("($0.00)");
  });

  describe("when the USD calculation has a floating-point error", () => {
    it("should show the rounded USD amount in the tooltip", async () => {
      // 0.000131072 * 3890.02 is 0.50987270144000001 in floating point.
      renderEtherDisplay(
        <EtherDisplay weiAmount={131072000000000n} ethUsdPrice={3890.02} />
      );

      expect(container.textContent).toContain("($0.51)");
      expect(await focusTooltip()).toBe("$0.50987270144");
    });
  });

  describe("when the USD amount is large", () => {
    it("should show 2 decimals and the full amount in the tooltip", async () => {
      renderEtherDisplay(
        <EtherDisplay
          weiAmount={1000000000000000000n}
          usdAmount="104.9292046336"
        />
      );

      expect(container.textContent).toContain("($104.93)");
      expect(await focusTooltip()).toBe("$104.9292046336");
    });
  });

  describe("when the USD amount is less than $0.01", () => {
    it("should show 2 significant digits and the full amount in the tooltip", async () => {
      renderEtherDisplay(
        <EtherDisplay weiAmount={1n} usdAmount="0.0000000014778761216" />
      );

      expect(container.textContent).toContain("($0.0000000015)");
      expect(await focusTooltip()).toBe("$0.0000000014778761216");
    });
  });

  describe("when the rounded USD amount is the full amount", () => {
    it("should not show a tooltip", () => {
      renderEtherDisplay(
        <EtherDisplay weiAmount={1000000000000000000n} ethUsdPrice={3200} />
      );

      expect(container.textContent).toContain("($3,200.00)");
      expect(container.querySelector("button")).toBeNull();
    });
  });
});

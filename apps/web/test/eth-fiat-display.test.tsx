// @vitest-environment happy-dom
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EthFiatDisplay } from "../src/components/Displays/EthFiatDisplay";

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

function render(element: ReactElement) {
  root = createRoot(container);
  act(() => root?.render(element));
}

async function focusTooltip() {
  const trigger = container.querySelector("button");

  expect(trigger).not.toBeNull();
  await act(async () => trigger?.focus());

  return document.querySelector('[role="tooltip"]')?.textContent;
}

describe("EthFiatDisplay", () => {
  describe("when the amount is $0.01 or more", () => {
    it("should show 2 decimals and the full amount in the tooltip", async () => {
      render(<EthFiatDisplay amount={0.4523891234} />);

      expect(container.textContent).toBe("$0.45");
      expect(await focusTooltip()).toBe("$0.4523891234");
    });
  });

  describe("when the amount is less than $0.01", () => {
    it("should show 2 significant digits and the full amount in the tooltip", async () => {
      // A blob gas price of 1 wei at an ETH price of $3,890.02.
      render(<EthFiatDisplay amount={1e-18 * 3890.02} />);

      expect(container.textContent).toBe("$0.0000000000000039");
      expect(await focusTooltip()).toBe("$0.00000000000000389002");
    });
  });

  describe("when the amount has a floating-point error", () => {
    it("should remove the error from the tooltip", async () => {
      // 0.000131072 * 3890.02 is 0.50987270144000001 in floating point.
      render(<EthFiatDisplay amount={0.000131072 * 3890.02} />);

      expect(container.textContent).toBe("$0.51");
      expect(await focusTooltip()).toBe("$0.50987270144");
    });
  });

  describe("when the amount is zero", () => {
    it("should show $0.00 without a tooltip", () => {
      render(<EthFiatDisplay amount={0} />);

      expect(container.textContent).toBe("$0.00");
      expect(container.querySelector("button")).toBeNull();
    });
  });
});

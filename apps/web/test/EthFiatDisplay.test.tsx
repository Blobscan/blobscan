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
    it.each([
      [0.4523891234, "$0.45", "$0.4523891234"],
      ["104.9292046336", "$104.93", "$104.9292046336"],
      [1234567.891, "$1,234,567.89", "$1,234,567.891"],
    ])(
      "should show %s with 2 decimals and the full amount in the tooltip",
      async (amount, expected, expectedFull) => {
        render(<EthFiatDisplay amount={amount} />);

        expect(container.textContent).toBe(expected);
        expect(await focusTooltip()).toBe(expectedFull);
      }
    );

    it("should not show a tooltip when the amount has 2 decimals or less", () => {
      render(<EthFiatDisplay amount="3200" />);

      expect(container.textContent).toBe("$3,200.00");
      expect(container.querySelector("button")).toBeNull();
    });
  });

  describe("when the amount is less than $0.01", () => {
    it.each([
      [0.0000000014778761216, "$0.0000000015", "$0.0000000014778761216"],
      // A blob gas price of 1 wei at an ETH price of $3,890.02.
      [1e-18 * 3890.02, "$0.0000000000000039", "$0.00000000000000389002"],
      ["0.0012345", "$0.0012", "$0.0012345"],
    ])(
      "should show %s with 2 significant digits and the full amount in the tooltip",
      async (amount, expected, expectedFull) => {
        render(<EthFiatDisplay amount={amount} />);

        expect(container.textContent).toBe(expected);
        expect(await focusTooltip()).toBe(expectedFull);
      }
    );

    it.each([
      [0.0000000020395, "$0.0000000020"],
      [0.003, "$0.0030"],
    ])("should keep the 0 at the end of %s and show %s", (amount, expected) => {
      render(<EthFiatDisplay amount={amount} />);

      expect(container.textContent).toBe(expected);
    });
  });

  describe("when the amount rounds up to $0.01", () => {
    it.each([0.00999, 0.00995])("should show %s as $0.01", (amount) => {
      render(<EthFiatDisplay amount={amount} />);

      expect(container.textContent).toBe("$0.01");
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
    it.each([0, "0"])("should show %s as $0.00 without a tooltip", (amount) => {
      render(<EthFiatDisplay amount={amount} />);

      expect(container.textContent).toBe("$0.00");
      expect(container.querySelector("button")).toBeNull();
    });
  });
});

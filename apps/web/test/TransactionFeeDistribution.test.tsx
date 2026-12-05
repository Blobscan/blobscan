// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react-dom/test-utils";
import { describe, expect, it, vi } from "vitest";

import { TransactionFeeDistribution } from "../src/components/TransactionFeeDistribution";

describe("Transaction fee distribution", () => {
  it("splits total fees without counting the priority fee twice", () => {
    const markup = renderToStaticMarkup(
      <TransactionFeeDistribution
        executionBaseFee={3603503358000n}
        priorityFee={42000000000000n}
        blobFee={1327174254592n}
      />
    );
    expect(markup).toContain("0.000003603503358 ETH");
    expect(markup).toContain("0.000042 ETH");
    expect(markup).toContain("89.49");
    expect(markup).not.toMatch(/aria-label="[^"]*%/);
    expect(markup).toContain("0.000001327174254592 ETH");
  });

  it("omits missing and zero total fees", () => {
    for (const executionBaseFee of [null, undefined, 0n]) {
      expect(
        renderToStaticMarkup(
          <TransactionFeeDistribution
            executionBaseFee={executionBaseFee}
            priorityFee={0n}
            blobFee={0n}
          />
        )
      ).toBe("");
    }
  });

  it("keeps large amounts exact and accepts zero segments", () => {
    const markup = renderToStaticMarkup(
      <TransactionFeeDistribution
        executionBaseFee={10n ** 30n}
        priorityFee={0n}
        blobFee={10n ** 30n}
      />
    );
    expect(markup).toContain("1000000000000 ETH");
    expect(markup).not.toContain("NaN");
    expect(markup).not.toContain("Infinity");
  });
});

it("highlights the matching legend on hover and keyboard focus", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  try {
    act(() =>
      root.render(
        <TransactionFeeDistribution
          executionBaseFee={8n}
          priorityFee={1n}
          blobFee={1n}
        />
      )
    );
    const trigger = container.querySelectorAll("button")[1]!;
    const legend = Array.from(container.querySelectorAll("span")).find(
      (element) => element.textContent === "Priority 10.00%"
    )!;
    await act(async () =>
      trigger.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }))
    );
    expect(legend.className).toContain("text-positive-light");
    await act(async () =>
      trigger.dispatchEvent(new MouseEvent("mouseout", { bubbles: true }))
    );
    expect(legend.className).not.toContain("text-positive-light");
    await act(async () => trigger.focus());
    expect(legend.className).toContain("text-positive-light");
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    await act(async () => trigger.blur());
    expect(legend.className).not.toContain("text-positive-light");
  } finally {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});

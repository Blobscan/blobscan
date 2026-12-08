// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { describe, expect, it } from "vitest";

import {
  formatSecondaryValue,
  MetricCard,
} from "~/components/Cards/MetricCard";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

const { container, render } = setupReducedMotionRoot();

// Gives the text of the tooltip of the value.
async function focusTooltip() {
  const trigger = container.querySelector("button");

  await act(async () => trigger?.focus());

  return document.querySelector('[role="tooltip"]')?.textContent;
}

describe("MetricCard", () => {
  describe("when the second value has a label", () => {
    it("should show the label after the value", async () => {
      await render(
        <MetricCard
          name="Blob Space Utilization"
          metric={{
            primary: { value: 8.95, type: "percentage" },
            secondary: {
              value: 13.43,
              type: "percentage",
              label: "of target",
            },
          }}
        />
      );

      expect(container.textContent).toContain("(13.43% of target)");
    });
  });

  describe("when the second value is a percentage with many decimals", () => {
    it("should show at most two decimals", async () => {
      await render(
        <MetricCard
          name="Total Blob Usage Size"
          metric={{
            primary: { value: 1024, type: "bytes" },
            secondary: { value: 50.00086030869241, type: "percentage" },
          }}
        />
      );

      expect(container.textContent).toContain("(50%)");
    });
  });

  // The value animates, so the tests read its placeholder. The placeholder
  // has the final format of the value, with 8 in place of each number.
  describe("when the value is a large number", () => {
    it("should show it in compact notation", async () => {
      await render(
        <MetricCard
          name="Total Blob Gas Used"
          metric={{ primary: { value: 2_500_000_000 } }}
        />
      );

      expect(container.textContent).toContain("8.8B");
    });

    it("should show the full value in a tooltip", async () => {
      await render(
        <MetricCard
          name="Total Blob Gas Used"
          metric={{ primary: { value: BigInt("23596232491") } }}
        />
      );

      expect(container.textContent).toContain("88.8B");
      expect(await focusTooltip()).toBe("23,596,232,491");
    });
  });

  describe("when the value is a large negative number", () => {
    it("should show it in compact notation, with the full value in a tooltip", async () => {
      await render(
        <MetricCard
          name="Total Gas Saved"
          metric={{ primary: { value: -2_500_000_000 } }}
        />
      );

      expect(container.textContent).toContain("-8.8B");
      expect(await focusTooltip()).toBe("-2,500,000,000");
    });
  });

  describe("when a compact card shortens the value", () => {
    it("should show the full value in a tooltip", async () => {
      await render(
        <MetricCard
          name="Total Blobs"
          compact
          metric={{ primary: { value: 1_234_567, unit: "blobs" } }}
        />
      );

      expect(container.textContent).toContain("8.8M");
      expect(await focusTooltip()).toBe("1,234,567 blobs");
    });
  });

  describe("when a compact card does not shorten the value", () => {
    it("should show no tooltip", async () => {
      await render(
        <MetricCard
          name="Total Blobs"
          compact
          metric={{ primary: { value: 950 } }}
        />
      );

      expect(container.textContent).toContain("888");
      expect(container.querySelector("button")).toBeNull();
    });
  });

  describe("when a size shows in a large byte unit", () => {
    it("should show the size in bytes in a tooltip", async () => {
      await render(
        <MetricCard
          name="Total Blob Size"
          metric={{ primary: { value: 1_610_612_736, type: "bytes" } }}
        />
      );

      expect(container.textContent).toContain("1.5GiB");
      expect(await focusTooltip()).toBe("1,610,612,736 bytes");
    });
  });

  describe("when a size shows in bytes", () => {
    it("should show no tooltip", async () => {
      await render(
        <MetricCard
          name="Total Blob Size"
          metric={{ primary: { value: 512, type: "bytes" } }}
        />
      );

      expect(container.textContent).toContain("512B");
      expect(container.querySelector("button")).toBeNull();
    });
  });

  describe("when an amount is rounded", () => {
    it("should show the full amount in a tooltip", async () => {
      await render(
        <MetricCard
          name="Avg. Blob Gas Price"
          metric={{
            primary: { value: BigInt("12345678912"), type: "ethereum" },
          }}
        />
      );

      expect(container.textContent).toContain("12.346Gwei");
      expect(await focusTooltip()).toBe("12.345678912 Gwei");
    });
  });

  describe("when an amount is not rounded", () => {
    it("should show no tooltip", async () => {
      await render(
        <MetricCard
          name="Total Fees"
          metric={{
            primary: { value: BigInt("5000000000000000000"), type: "ethereum" },
          }}
        />
      );

      expect(container.textContent).toContain("5Ether");
      expect(container.querySelector("button")).toBeNull();
    });
  });

  describe("when the value is less than a billion", () => {
    it("should show the full value with no tooltip", async () => {
      await render(
        <MetricCard
          name="Total Blobs"
          metric={{ primary: { value: 999_999_999 } }}
        />
      );

      expect(container.textContent).toContain("888,888,888");
      expect(container.querySelector("button")).toBeNull();
    });
  });

  describe("when an amount in wei has more than 6 integer digits", () => {
    it("should show it in Gwei, with 3 significant digits", async () => {
      await render(
        <MetricCard
          name="Avg. Blob Gas Price"
          metric={{ primary: { value: 89_674_921.222, type: "ethereum" } }}
        />
      );

      expect(container.textContent).toContain("0.0897Gwei");
    });

    it("should show the full amount in a tooltip", async () => {
      await render(
        <MetricCard
          name="Avg. Blob Gas Price"
          metric={{ primary: { value: 89_674_921.222, type: "ethereum" } }}
        />
      );

      expect(await focusTooltip()).toBe("89,674,921.222 wei");
    });
  });

  describe("when an amount in wei has 6 integer digits or less", () => {
    it("should show it in wei with no tooltip", async () => {
      await render(
        <MetricCard
          name="Avg. Blob Gas Price"
          metric={{ primary: { value: 999_999, type: "ethereum" } }}
        />
      );

      expect(container.textContent).toContain("999,999wei");
      expect(container.querySelector("button")).toBeNull();
    });
  });

  describe("when an amount in Gwei has more than 6 integer digits", () => {
    it("should show it in ether", async () => {
      await render(
        <MetricCard
          name="Total Fees"
          metric={{
            primary: { value: BigInt("12345678000000000"), type: "ethereum" },
          }}
        />
      );

      expect(container.textContent).toContain("0.0123Ether");
    });
  });

  describe("when the value has a unit", () => {
    it("should show the unit after the value", async () => {
      await render(
        <MetricCard
          name="Total Blob Size"
          metric={{ primary: { value: 2 * 1024 ** 3, type: "bytes" } }}
        />
      );

      // The placeholder "8", the animated value, then the unit.
      expect(container.textContent).toMatch(/GiB$/);
    });
  });

  describe("when the value is not known", () => {
    it("should show N/A in the tertiary color, with no unit", async () => {
      await render(
        <MetricCard
          name="Total Blob Size"
          metric={{ primary: { value: null, type: "bytes" } }}
        />
      );

      const label = Array.from(container.querySelectorAll("span")).find(
        (el) => el.textContent === "N/A"
      );

      expect(label?.className).toContain("text-contentTertiary-light");
      expect(label?.className).toContain("dark:text-contentTertiary-dark");
      expect(container.textContent).toBe("Total Blob SizeN/A");
    });
  });

  describe("when the card has a footer but no value", () => {
    it("should show the footer", async () => {
      await render(
        <MetricCard name="Blob Usage Distribution" footer={<p>Bar</p>} />
      );

      expect(container.querySelector("p")?.textContent).toBe("Bar");
    });
  });

  describe("when the card has a bar", () => {
    it("should use less padding than a card without a bar", async () => {
      await render(<MetricCard name="Total Fees" footer={<p>Bar</p>} />);

      expect(container.firstElementChild?.className).toContain("p-4");
      expect(container.firstElementChild?.className).not.toContain("p-6");
    });
  });

  describe("when the card has no bar", () => {
    it("should use the default padding", async () => {
      await render(<MetricCard name="ETH Burned" />);

      expect(container.firstElementChild?.className).toContain("p-6");
    });
  });
});

describe("formatSecondaryValue", () => {
  describe("when the value is a percentage", () => {
    it("should round it to two decimals and drop trailing zeros", () => {
      expect(formatSecondaryValue({ value: 13.4349, type: "percentage" })).toBe(
        "13.43%"
      );
      expect(formatSecondaryValue({ value: 25, type: "percentage" })).toBe(
        "25%"
      );
    });
  });

  describe("when the value is not a percentage", () => {
    it("should show it with no unit", () => {
      expect(formatSecondaryValue({ value: 42 })).toBe("42");
    });
  });

  describe("when the value is not known", () => {
    it("should give an empty text", () => {
      expect(formatSecondaryValue({ value: null, type: "percentage" })).toBe(
        ""
      );
    });
  });
});

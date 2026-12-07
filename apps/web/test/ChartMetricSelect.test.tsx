// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ChartMetricSelect } from "~/components/Selects";
import type { ChartMetricOption } from "~/components/Selects";
import {
  getOptions,
  openOptions,
  selectOption,
} from "./helpers/select-options";

type Metric = "blobs" | "size";

const OPTIONS: readonly ChartMetricOption<Metric>[] = [
  { value: "blobs", label: "Blobs", description: "Number of blobs" },
  { value: "size", label: "Size", description: "Bytes, with padding" },
];

let unmount: (() => void) | undefined;

function renderSelect(value: Metric, onChange: (value: Metric) => void) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(
      <ChartMetricSelect
        options={OPTIONS}
        value={value}
        onChange={onChange}
        aria-label="Select the chart metric"
      />
    );
  });

  unmount = () => {
    act(() => root.unmount());
    container.remove();
  };

  return container.querySelector("button");
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("ChartMetricSelect", () => {
  describe("when it renders", () => {
    it("should show the label of the selected option in the button", () => {
      const button = renderSelect("size", vi.fn());

      expect(button?.textContent).toBe("Size");
      expect(button?.getAttribute("aria-label")).toBe(
        "Select the chart metric"
      );
    });
  });

  describe("when the user opens the menu", () => {
    it("should show each option with its description", async () => {
      await openOptions(renderSelect("blobs", vi.fn()));

      expect(getOptions().map((o) => o.textContent)).toEqual([
        "BlobsNumber of blobs",
        "SizeBytes, with padding",
      ]);
    });

    it("should mark the selected option", async () => {
      await openOptions(renderSelect("size", vi.fn()));

      expect(getOptions().map((o) => o.getAttribute("aria-selected"))).toEqual([
        "false",
        "true",
      ]);
    });
  });

  describe("when the user selects an option", () => {
    it("should give the value of the option", async () => {
      const onChange = vi.fn();

      await openOptions(renderSelect("blobs", onChange));
      await selectOption(getOptions()[1]);

      expect(onChange).toHaveBeenCalledWith("size");
    });
  });
});

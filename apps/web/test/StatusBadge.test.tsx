import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { StatusBadge } from "../src/components/Badges/StatusBadge";

describe("StatusBadge", () => {
  it.each([
    ["success", "Success"],
    ["failed", "Failed"],
  ] as const)("shows execution status %s", (status, label) => {
    const markup = renderToStaticMarkup(<StatusBadge status={status} />);
    expect(markup).toContain(label);
  });
});

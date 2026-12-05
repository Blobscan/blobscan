// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react-dom/test-utils";
import { describe, expect, it, vi } from "vitest";

import { ContentReveal } from "../src/components/ContentReveal";
import { DetailsValueSkeleton } from "../src/components/DetailsValueSkeleton";
import { DetailsLayout } from "../src/components/Layouts/DetailsLayout";

vi.mock("~/hooks/useExternalExplorers", () => ({
  useExternalExplorers: () => ({ explorers: [], buildResourceUrl: () => "" }),
}));
vi.mock("~/hooks/useBreakpoint", () => ({ useBreakpoint: () => "md" }));

describe("DetailsLayout loading values", () => {
  it("keeps field labels visible and renders one skeleton per value", () => {
    const markup = renderToStaticMarkup(
      <DetailsLayout
        header="Block Details"
        fields={undefined}
        loadingFields={["Hash", "Blob Usage", "Blob Transaction Fees"]}
      />
    );
    expect(markup).toContain(">Hash<");
    expect(markup).toContain(">Blob Usage<");
    expect(markup).toContain(">Blob Transaction Fees<");
    expect(markup.match(/class="react-loading-skeleton"/g)).toHaveLength(3);
    expect(markup).not.toContain("content-reveal");
    expect(markup).not.toContain("animation-delay");
  });

  it("uses badge and bar shapes for configured values", () => {
    const markup = renderToStaticMarkup(
      <DetailsLayout
        header="Transaction Details"
        fields={undefined}
        loadingFields={[
          {
            name: "Status",
            value: <DetailsValueSkeleton variant="badge" count={2} />,
          },
          { name: "Blob Usage", value: <DetailsValueSkeleton variant="bar" /> },
          {
            name: "Total Fee",
            value: <DetailsValueSkeleton variant="distribution" />,
          },
        ]}
      />
    );
    expect(markup.match(/border-radius:999px/g)).toHaveLength(2);
    expect(markup.match(/height:4px/g)).toHaveLength(2);
    expect(markup).toContain(">Total Fee<");
  });

  it("keeps subfield labels visible while their values load", () => {
    const markup = renderToStaticMarkup(
      <DetailsValueSkeleton variant="subfields" labels={["Base", "Priority"]} />
    );
    expect(markup).toContain("Base:");
    expect(markup).toContain("Priority:");
    expect(markup.match(/class="react-loading-skeleton"/g)).toHaveLength(2);
  });

  it("replaces loading values with data, including zero", () => {
    const markup = renderToStaticMarkup(
      <DetailsLayout
        header="Block Details"
        fields={[{ name: "Blob Usage", value: 0 }]}
        loadingFields={["Hash", "Blob Usage"]}
      />
    );
    expect(markup).toContain(">Blob Usage<");
    expect(markup).toContain(">0<");
    expect(markup).not.toContain("react-loading-skeleton");
    expect(markup).not.toContain(">Hash<");
    expect(markup).toContain("content-reveal");
  });
});

it("keeps helper icons and labels visible when values replace skeletons", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const shared = {
    header: "Transaction Details",
    fieldHelp: {
      "Execution Fee": "The execution fee paid by the transaction.",
    },
    loadingFields: [
      {
        name: "Execution Fee",
        value: (
          <DetailsValueSkeleton
            variant="subfields"
            labels={["Base", "Priority"]}
          />
        ),
      },
    ],
  };
  try {
    act(() => root.render(<DetailsLayout {...shared} fields={undefined} />));
    const helper = container.querySelector('[aria-label="More information"]');
    expect(helper).not.toBeNull();
    expect(container.querySelectorAll(".react-loading-skeleton")).toHaveLength(
      2
    );
    expect(container.querySelector(".content-reveal")).toBeNull();

    act(() =>
      root.render(
        <DetailsLayout
          {...shared}
          fields={[
            {
              name: "Execution Fee",
              revealValue: false,
              value: (
                <div>
                  {["Base", "Priority"].map((label) => (
                    <div key={label}>
                      <span data-label>{label}:</span>
                      <ContentReveal>
                        <span data-value>1 ETH</span>
                      </ContentReveal>
                    </div>
                  ))}
                </div>
              ),
            },
          ]}
        />
      )
    );
    expect(container.querySelector('[aria-label="More information"]')).toBe(
      helper
    );
    expect(helper?.closest(".content-reveal")).toBeNull();
    expect(container.querySelector(".react-loading-skeleton")).toBeNull();
    for (const label of container.querySelectorAll("[data-label]")) {
      expect(label.closest(".content-reveal")).toBeNull();
    }
    for (const value of container.querySelectorAll("[data-value]")) {
      expect(value.closest(".content-reveal")).not.toBeNull();
    }
  } finally {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});

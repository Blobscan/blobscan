import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EtherDisplay } from "../src/components/Displays/EtherDisplay";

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
    it("should show the rounded USD amount", () => {
      // 0.000131072 * 3890.02 is 0.50987270144000001 in floating point.
      const markup = renderToStaticMarkup(
        <EtherDisplay weiAmount={131072000000000n} ethUsdPrice={3890.02} />
      );

      expect(markup).toContain("($0.50987270144)");
    });
  });
});

import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

describe("robots.txt", () => {
  describe("when a crawler reads it", () => {
    it("should block blob URLs that have a query", () => {
      const robots = readFileSync(
        path.resolve(__dirname, "../public/robots.txt"),
        "utf8"
      );

      expect(robots).toMatch(/^User-agent: \*$/m);
      expect(robots).toMatch(/^Disallow: \/blob\/\*\?$/m);
    });
  });
});

import fs from "fs";
import { describe, expect, it } from "vitest";

import { buildChainForksJson, CHAIN_FORKS_PATH } from "../scripts/chain-forks";

describe("chain forks file", () => {
  describe("when the chains of this package change", () => {
    it("should match the chain forks file that Dagster reads (run `pnpm --filter @blobscan/chains export:chain-forks` to update it)", () => {
      const committed = fs.readFileSync(CHAIN_FORKS_PATH, "utf8");

      expect(committed).toBe(buildChainForksJson());
    });
  });
});

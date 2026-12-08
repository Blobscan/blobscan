import { Chain } from "../Chain";
import { gnosisBlobParams } from "./gnosis-blob-params";

// Gnosis's testnet. Fork epochs from gnosischain/configs (chiado/config.yaml),
// genesis 1665396300, 16 slots of 5 seconds. Fusaka (Fulu, 2026-03-16) kept
// the blob parameters, so it needs no entry here.
export const chiado = new Chain(
  10200,
  "chiado",
  { number: 8_021_391 },
  {
    dencun: {
      activationDate: new Date("2024-01-31T18:15:40Z"),
      activationSlot: 8_265_728,
      blobParamOverrides: gnosisBlobParams,
    },
    pectra: {
      activationDate: new Date("2025-03-06T09:43:40Z"),
      activationSlot: 15_171_584,
      blobParamOverrides: gnosisBlobParams,
    },
  },
  16,
  5
);

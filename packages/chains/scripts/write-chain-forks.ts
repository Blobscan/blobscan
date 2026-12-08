import fs from "fs";

import { buildChainForksJson, CHAIN_FORKS_PATH } from "./chain-forks";

fs.writeFileSync(CHAIN_FORKS_PATH, buildChainForksJson());

console.log(`Wrote ${CHAIN_FORKS_PATH}`);

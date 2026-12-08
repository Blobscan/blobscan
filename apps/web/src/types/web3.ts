import type { z } from "@blobscan/zod";

import type { networkSchema } from "~/env";

export type ChainId = 1 | 100 | 10200 | 560048 | 11155111;

export type Network = z.infer<typeof networkSchema>;

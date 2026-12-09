import { createForkBlobParams } from "./blob-params";

export const dencun = createForkBlobParams({
  blobBaseFeeUpdateFraction: BigInt(3_338_477),
  maxBlobsPerBlock: 6,
  targetBlobsPerBlock: 3,
});

export const pectra = createForkBlobParams({
  blobBaseFeeUpdateFraction: BigInt(5_007_716),
  maxBlobsPerBlock: 9,
  targetBlobsPerBlock: 6,
});

export const bpo1 = createForkBlobParams({
  blobBaseFeeUpdateFraction: BigInt(8_346_193),
  maxBlobsPerBlock: 15,
  targetBlobsPerBlock: 10,
});

export const bpo2 = createForkBlobParams({
  blobBaseFeeUpdateFraction: BigInt(11_684_671),
  maxBlobsPerBlock: 21,
  targetBlobsPerBlock: 14,
});

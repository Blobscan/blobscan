import { useChain } from "./useChain";

/**
 * The size of a blob in bytes and the blob gas of one blob, from the latest
 * fork of the network. Both are undefined while the chain loads.
 */
export function useBlobParams() {
  const chain = useChain();
  const blobParams = chain?.latestFork.blobParams;

  return {
    blobSize: blobParams
      ? blobParams.bytesPerFieldElement * blobParams.fieldElementsPerBlob
      : undefined,
    gasPerBlob: blobParams?.gasPerBlob,
  };
}

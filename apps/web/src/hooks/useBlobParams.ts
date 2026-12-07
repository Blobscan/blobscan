import { useChain } from "./useChain";

/**
 * The blob gas of one blob, from the latest fork of the network. It is
 * undefined while the chain loads.
 */
export function useBlobParams() {
  const chain = useChain();

  return { gasPerBlob: chain?.latestFork.blobParams.gasPerBlob };
}

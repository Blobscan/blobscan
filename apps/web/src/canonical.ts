import { routes } from "./routes";
import { versionedHashSchema } from "./schemas/utils";

type BlobCanonicalUrlParams = {
  /** The blob id in the route: a versioned hash or a KZG commitment. */
  blobId: string | undefined;
  /** The versioned hash of the loaded blob, if the blob has loaded. */
  loadedVersionedHash: string | undefined;
  /** The origin of the site that serves the page. */
  origin: string | undefined;
};

/**
 * Gets the absolute canonical URL of a blob page. The canonical URL always
 * uses the versioned hash and has no position (`?tx=&index=`).
 *
 * If the route id is a versioned hash, the function uses it. Thus the URL does
 * not wait for the blob to load. Otherwise (for example, a KZG commitment), the
 * function uses the versioned hash of the loaded blob. A versioned hash in
 * capital letters is not valid, so it also waits for the loaded blob.
 *
 * Returns `undefined` if there is no versioned hash or no origin.
 */
export function getBlobCanonicalUrl({
  blobId,
  loadedVersionedHash,
  origin,
}: BlobCanonicalUrlParams): string | undefined {
  if (!origin) {
    return;
  }

  const versionedHash = [blobId, loadedVersionedHash].find(
    (value) => versionedHashSchema.safeParse(value).success
  );

  if (!versionedHash) {
    return;
  }

  return new URL(routes.blob(versionedHash), origin).toString();
}

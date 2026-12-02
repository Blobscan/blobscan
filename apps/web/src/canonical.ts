import { routes } from "./routes";

const VERSIONED_HASH_REGEX = /^0x01[a-f0-9]{62}$/;

/**
 * Gets the absolute canonical URL of a blob page. The canonical URL always
 * uses the versioned hash and has no position (`?tx=&index=`).
 *
 * Returns `undefined` if the value is not a versioned hash (for example, a KZG
 * commitment) or if there is no origin.
 */
export function getBlobCanonicalUrl(
  versionedHash: string | undefined,
  origin: string | undefined
): string | undefined {
  if (!versionedHash || !origin || !VERSIONED_HASH_REGEX.test(versionedHash)) {
    return;
  }

  return new URL(routes.blob(versionedHash), origin).toString();
}

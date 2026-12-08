import { env } from "~/env";

/**
 * Gateway that serves Swarm references. It must match the URL built for the
 * `swarm` and `swarmycloud` storages in `@blobscan/db`'s computed fields.
 */
export const SWARM_GATEWAY_URL = "https://api.gateway.ethswarm.org";

function trimTrailingSlashes(url: string) {
  return url.replace(/\/+$/, "");
}

/**
 * URL prefixes the blob data of `storage` can be fetched from. They are built
 * from the same settings the web app uses to compute the blob data URLs, so
 * any URL it hands to the browser is accepted and nothing else is.
 */
export function getAllowedBlobDataUrlPrefixes(storage: string): string[] {
  switch (storage) {
    case "google": {
      const bucket = env.GOOGLE_STORAGE_BUCKET_NAME;

      if (!bucket) {
        return [];
      }

      const prefixes = [`https://storage.googleapis.com/${bucket}/`];

      if (env.GOOGLE_STORAGE_API_ENDPOINT) {
        const endpoint = trimTrailingSlashes(env.GOOGLE_STORAGE_API_ENDPOINT);

        // Signed URLs keep the `<endpoint>/<bucket>/<object>` path, and the
        // JSON API path is what emulators such as fake-gcs-server serve.
        prefixes.push(
          `${endpoint}/${bucket}/`,
          `${endpoint}/storage/v1/b/${bucket}/o/`
        );
      }

      return prefixes;
    }
    case "postgres":
      return [`${trimTrailingSlashes(env.BLOBSCAN_API_BASE_URL)}/blobs/`];
    case "weavevm":
      return env.WEAVEVM_STORAGE_API_BASE_URL
        ? [`${trimTrailingSlashes(env.WEAVEVM_STORAGE_API_BASE_URL)}/v1/blob/`]
        : [];
    case "s3":
      return env.S3_STORAGE_ENDPOINT && env.S3_STORAGE_BUCKET_NAME
        ? [
            `${trimTrailingSlashes(env.S3_STORAGE_ENDPOINT)}/${
              env.S3_STORAGE_BUCKET_NAME
            }/`,
          ]
        : [];
    case "ipfs":
      return [`${trimTrailingSlashes(env.IPFS_STORAGE_GATEWAY_URL)}/ipfs/`];
    case "swarm":
    case "swarmycloud":
      return [`${SWARM_GATEWAY_URL}/bzz/`];
    default:
      return [];
  }
}

function parseHttpUrl(url: string | URL): URL | undefined {
  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    return;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return;
  }

  // `https://allowed.host@other.host/` is a request to `other.host`.
  if (parsed.username || parsed.password) {
    return;
  }

  return parsed;
}

/**
 * Whether `url` points inside one of the locations `storage` serves blob data
 * from. The URL is parsed first, so dot segments (`/bucket/../other/`) are
 * resolved before the path is compared.
 */
export function isAllowedBlobDataUrl(storage: string, url: string | URL) {
  const parsed = parseHttpUrl(url);

  if (!parsed) {
    return false;
  }

  return getAllowedBlobDataUrlPrefixes(storage).some((prefix) => {
    const allowed = parseHttpUrl(prefix);

    return (
      !!allowed &&
      parsed.origin === allowed.origin &&
      parsed.pathname.startsWith(allowed.pathname)
    );
  });
}

/**
 * Whether a storage may redirect a blob data request to `url`. Besides the
 * allowed locations, IPFS subdomain gateways redirect
 * `<gateway>/ipfs/<cid>` to `<cid>.ipfs.<gateway host>`, which is accepted when
 * it keeps the gateway's protocol and port.
 */
export function isAllowedBlobDataRedirect(storage: string, url: string | URL) {
  if (isAllowedBlobDataUrl(storage, url)) {
    return true;
  }

  if (storage !== "ipfs") {
    return false;
  }

  const parsed = parseHttpUrl(url);
  const gateway = parseHttpUrl(env.IPFS_STORAGE_GATEWAY_URL);

  return (
    !!parsed &&
    !!gateway &&
    parsed.protocol === gateway.protocol &&
    parsed.port === gateway.port &&
    parsed.hostname.endsWith(`.ipfs.${gateway.hostname}`)
  );
}

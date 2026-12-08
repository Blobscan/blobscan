import type { NextApiRequest, NextApiResponse } from "next";

import { env } from "~/env";
import {
  isAllowedBlobDataRedirect,
  isAllowedBlobDataUrl,
} from "~/server/blob-data-urls";

const BLOB_DATA_FETCH_TIMEOUT_MS = 15_000;
const MAX_BLOB_DATA_REDIRECTS = 3;
// A blob is 131,072 bytes, or 262,146 characters as 0x-prefixed hex. Twice
// that leaves room for any encoding a storage uses and still bounds the
// memory a single request can take.
const MAX_BLOB_DATA_RESPONSE_BYTES = 512 * 1024;

class BlobDataFetchError extends Error {
  constructor(readonly statusCode: number, message: string) {
    super(message);
    this.name = "BlobDataFetchError";
  }
}

async function fetchFromStorage(storage: string, url: URL) {
  const signal = AbortSignal.timeout(BLOB_DATA_FETCH_TIMEOUT_MS);
  let currentUrl = url;

  for (let redirects = 0; ; redirects++) {
    // The API key only ever goes to the Blobscan API, never to a location a
    // redirect points at.
    const headers =
      storage === "postgres" &&
      env.BLOB_DATA_API_KEY &&
      isAllowedBlobDataUrl("postgres", currentUrl)
        ? { Authorization: `Bearer ${env.BLOB_DATA_API_KEY}` }
        : undefined;
    const response = await fetch(currentUrl, {
      headers,
      redirect: "manual",
      signal,
    });
    const location = response.headers.get("location");

    if (response.status < 300 || response.status >= 400 || !location) {
      return { response, url: currentUrl };
    }

    await response.body?.cancel();

    if (redirects >= MAX_BLOB_DATA_REDIRECTS) {
      throw new BlobDataFetchError(502, "Too many redirects");
    }

    const nextUrl = new URL(location, currentUrl);

    if (!isAllowedBlobDataRedirect(storage, nextUrl)) {
      throw new BlobDataFetchError(
        502,
        `Storage ${storage} redirected to a URL that is not allowed`
      );
    }

    currentUrl = nextUrl;
  }
}

async function readBody(response: Response): Promise<Buffer> {
  const tooLarge = () =>
    new BlobDataFetchError(502, "Blob data response is too large");

  if (
    Number(response.headers.get("content-length")) >
    MAX_BLOB_DATA_RESPONSE_BYTES
  ) {
    await response.body?.cancel();
    throw tooLarge();
  }

  if (!response.body) {
    return Buffer.alloc(0);
  }

  // Chunked responses carry no Content-Length, so count while reading.
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;

  for (;;) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    size += value.byteLength;

    if (size > MAX_BLOB_DATA_RESPONSE_BYTES) {
      await reader.cancel();
      throw tooLarge();
    }

    chunks.push(value);
  }

  return Buffer.concat(chunks);
}

export default async function (req: NextApiRequest, res: NextApiResponse) {
  const { storage, url } = req.query;

  if (!storage || typeof storage !== "string") {
    return res.status(400).json({ message: "Blob data storage is required" });
  }

  if (!url || typeof url !== "string") {
    return res.status(400).json({ message: "Blob Data URL is required" });
  }

  // Only URLs of the locations this instance serves blob data from are
  // fetched. Any other URL would make the server request an arbitrary
  // address on the caller's behalf.
  if (!isAllowedBlobDataUrl(storage, url)) {
    return res
      .status(400)
      .json({ message: `URL is not allowed for storage ${storage}` });
  }

  const isBlobscanStorageRef = storage === "postgres";
  // An IPFS raw block is always binary. Do not use the gateway Content-Type,
  // because the gateway can find the type from the first bytes and label a
  // blob as an image (for example image/x-icon).
  const isIpfsStorageRef = storage === "ipfs";

  try {
    const { response, url: finalUrl } = await fetchFromStorage(
      storage,
      new URL(url)
    );

    if (!response.ok) {
      await response.body?.cancel();

      return res.status(response.status).json({ message: response.statusText });
    }

    // Signed URLs carry a query string (e.g. `?X-Goog-Signature=...`), so the
    // file extension must be read from the pathname rather than the full URL.
    const pathname = finalUrl.pathname;
    const contentType = response.headers.get("content-type");
    const isBinaryFile =
      isIpfsStorageRef ||
      pathname.endsWith(".bin") ||
      contentType === "application/octet-stream";
    const isTextPlainFile =
      pathname.endsWith(".txt") ||
      contentType === "text/plain" ||
      contentType === "application/x-www-form-urlencoded";
    let blobData: Buffer;

    if (isBlobscanStorageRef) {
      const data: unknown = JSON.parse((await readBody(response)).toString());

      if (typeof data !== "string" || !data.startsWith("0x")) {
        return res.status(500).json({
          message: `Unexpected content fetched from storage ${storage} and url ${url}`,
        });
      }

      blobData = Buffer.from(data.slice(2));
    } else if (isTextPlainFile && !isIpfsStorageRef) {
      const data = (await readBody(response)).toString();

      blobData = Buffer.from(data.slice(2), "hex");
    } else if (isBinaryFile) {
      blobData = await readBody(response);
    } else {
      await response.body?.cancel();

      throw new Error(
        `Unexpected content type "${contentType}" for URL "${url}"`
      );
    }

    res.setHeader("Content-Type", "application/octet-stream");

    return res.status(200).send(blobData);
  } catch (err) {
    console.error("Failed to fetch blob data: ", err);

    if (err instanceof BlobDataFetchError) {
      return res.status(err.statusCode).json({ message: err.message });
    }

    if ((err as { name?: string } | undefined)?.name === "TimeoutError") {
      return res
        .status(504)
        .json({ message: "Timed out fetching the blob data" });
    }

    return res.status(500).json({ message: "Failed to fetch blob data" });
  }
}

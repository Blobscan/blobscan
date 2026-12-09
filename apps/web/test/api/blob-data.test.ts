import type { NextApiRequest, NextApiResponse } from "next";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { env } from "~/env";
import handler from "../../src/pages/api/blob-data";

vi.mock("~/env", () => ({
  env: {
    BLOB_DATA_API_KEY: "test-api-key",
    BLOBSCAN_API_BASE_URL: "https://api.blobscan.test",
    GOOGLE_STORAGE_BUCKET_NAME: "blobscan-test-bucket",
    IPFS_STORAGE_GATEWAY_URL: "https://gateway.example.com/",
    S3_STORAGE_ENDPOINT: "https://s3.example.com",
    S3_STORAGE_BUCKET_NAME: "blobscan-s3-bucket",
    SWARM_STORAGE_GATEWAY_URL: "https://api.gateway.ethswarm.org",
    WEAVEVM_STORAGE_API_BASE_URL: "https://loadnetwork.example.com",
  },
}));

const CID = "bafkreiddxnuvz3e7bivqw4lzgijkn3djem6ukysvvrbiq7adggbon56e4q";
const IPFS_URL = `https://gateway.example.com/ipfs/${CID}`;
const GOOGLE_URL =
  "https://storage.googleapis.com/blobscan-test-bucket/1/01/02/03/blob";
const POSTGRES_URL = "https://api.blobscan.test/blobs/0x0102/data";

// The first bytes of a blob that the gateway labels as an icon file.
const ICON_LIKE_BLOB = new Uint8Array([0x00, 0x00, 0x02, 0x00, 0xab, 0xcd]);

function createMockReq(query: Record<string, string | string[]>) {
  return { query } as unknown as NextApiRequest;
}

function createMockRes() {
  const res = {
    statusCode: 0,
    body: null as unknown,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(data: unknown) {
      res.body = data;
      return res;
    },
    send(data: unknown) {
      res.body = data;
      return res;
    },
    setHeader: vi.fn(),
  };

  return res;
}

async function callHandler(query: Record<string, string | string[]>) {
  const res = createMockRes();

  await handler(createMockReq(query), res as unknown as NextApiResponse);

  return res;
}

function stubFetch(...responses: Response[]) {
  const fetchMock = vi.fn();

  for (const response of responses) {
    fetchMock.mockResolvedValueOnce(response);
  }

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

function blobResponse(contentType: string, body: BodyInit = ICON_LIKE_BLOB) {
  return new Response(body, {
    status: 200,
    headers: { "content-type": contentType },
  });
}

function redirectResponse(location: string) {
  return new Response(null, { status: 302, headers: { location } });
}

function requestedUrls(fetchMock: ReturnType<typeof vi.fn>) {
  return fetchMock.mock.calls.map(([url]) => String(url));
}

describe("GET /api/blob-data", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it.each([
    "image/x-icon",
    "application/vnd.ipld.raw",
    "text/plain",
    "application/octet-stream",
  ])(
    "should return the raw bytes of an IPFS blob served as %s",
    async (contentType) => {
      stubFetch(blobResponse(contentType));

      const res = await callHandler({ storage: "ipfs", url: IPFS_URL });

      expect(res.statusCode).toBe(200);
      expect(res.setHeader).toHaveBeenCalledWith(
        "Content-Type",
        "application/octet-stream"
      );
      expect(res.body).toEqual(Buffer.from(ICON_LIKE_BLOB));
    }
  );

  it("should return 500 for an unknown content type of a non-IPFS storage", async () => {
    stubFetch(blobResponse("image/x-icon"));

    const res = await callHandler({ storage: "google", url: GOOGLE_URL });

    expect(res.statusCode).toBe(500);
  });

  it("should accept a signed URL of the configured bucket", async () => {
    const fetchMock = stubFetch(blobResponse("application/octet-stream"));

    const res = await callHandler({
      storage: "google",
      url: `${GOOGLE_URL}.bin?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Signature=abc`,
    });

    expect(res.statusCode).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  describe("when the URL is not one of the instance's storages", () => {
    it.each([
      ["ipfs", "https://attacker.example/ipfs/cid"],
      ["ipfs", "http://gateway.example.com/ipfs/cid"],
      ["ipfs", "https://gateway.example.com/other/cid"],
      ["google", "https://storage.googleapis.com/another-bucket/blob"],
      ["google", "https://storage.googleapis.com/blobscan-test-bucket/../x/y"],
      ["google", "https://storage.googleapis.com/blobscan-test-bucket%2F/x"],
      ["postgres", "https://attacker.example/blobs/0x01/data"],
      ["postgres", "https://api.blobscan.test@attacker.example/blobs/x"],
      ["postgres", "http://169.254.169.254/latest/meta-data/"],
      ["s3", "https://s3.example.com/another-bucket/blob"],
      ["weavevm", "https://loadnetwork.example.com/admin"],
      ["ipfs", "file:///etc/passwd"],
      ["ipfs", "not a url"],
      ["unknown", IPFS_URL],
    ])("should reject %s URL %s without fetching it", async (storage, url) => {
      const fetchMock = stubFetch();

      const res = await callHandler({ storage, url });

      expect(res.statusCode).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("should reject repeated query parameters", async () => {
      const fetchMock = stubFetch();

      const res = await callHandler({
        storage: "ipfs",
        url: [IPFS_URL, "https://attacker.example/"],
      });

      expect(res.statusCode).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe("the Blobscan API key", () => {
    it("should be sent to the Blobscan API", async () => {
      const fetchMock = stubFetch(
        new Response(JSON.stringify("0x0102"), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      );

      const res = await callHandler({ storage: "postgres", url: POSTGRES_URL });

      expect(res.statusCode).toBe(200);
      expect(fetchMock.mock.calls[0]?.[1]?.headers).toEqual({
        Authorization: "Bearer test-api-key",
      });
    });

    it("should not be sent for any other storage", async () => {
      const fetchMock = stubFetch(blobResponse("application/octet-stream"));

      await callHandler({ storage: "ipfs", url: IPFS_URL });

      expect(fetchMock.mock.calls[0]?.[1]?.headers).toBeUndefined();
    });
  });

  describe("redirects", () => {
    it("should not follow a redirect to another host", async () => {
      const fetchMock = stubFetch(
        redirectResponse("https://attacker.example/blob.bin")
      );

      const res = await callHandler({ storage: "google", url: GOOGLE_URL });

      expect(res.statusCode).toBe(502);
      expect(requestedUrls(fetchMock)).toEqual([GOOGLE_URL]);
    });

    it("should report a Swarm gateway that refuses the content", async () => {
      const swarmUrl = "https://api.gateway.ethswarm.org/bzz/0123abcd";
      const fetchMock = stubFetch(
        redirectResponse("https://bzz.link/forbidden?hash=0123abcd")
      );

      const res = await callHandler({ storage: "swarm", url: swarmUrl });

      expect(res.statusCode).toBe(502);
      expect(requestedUrls(fetchMock)).toEqual([swarmUrl]);
    });

    it("should reject Swarm URLs when no Swarm gateway is configured", async () => {
      const mutableEnv = env as { SWARM_STORAGE_GATEWAY_URL?: string };
      const gatewayUrl = mutableEnv.SWARM_STORAGE_GATEWAY_URL;
      const fetchMock = stubFetch();

      mutableEnv.SWARM_STORAGE_GATEWAY_URL = undefined;

      try {
        const res = await callHandler({
          storage: "swarm",
          url: "https://api.gateway.ethswarm.org/bzz/0123abcd",
        });

        expect(res.statusCode).toBe(400);
        expect(fetchMock).not.toHaveBeenCalled();
      } finally {
        mutableEnv.SWARM_STORAGE_GATEWAY_URL = gatewayUrl;
      }
    });

    it("should follow an IPFS subdomain gateway redirect", async () => {
      const subdomainUrl = `https://${CID}.ipfs.gateway.example.com/`;
      const fetchMock = stubFetch(
        redirectResponse(subdomainUrl),
        blobResponse("application/octet-stream")
      );

      const res = await callHandler({ storage: "ipfs", url: IPFS_URL });

      expect(res.statusCode).toBe(200);
      expect(requestedUrls(fetchMock)).toEqual([IPFS_URL, subdomainUrl]);
    });

    it("should stop after too many redirects", async () => {
      const fetchMock = stubFetch(
        ...Array.from({ length: 5 }, () => redirectResponse(IPFS_URL))
      );

      const res = await callHandler({ storage: "ipfs", url: IPFS_URL });

      expect(res.statusCode).toBe(502);
      expect(fetchMock).toHaveBeenCalledTimes(4);
    });
  });

  describe("response size", () => {
    it("should reject a declared body larger than the limit", async () => {
      stubFetch(
        new Response(ICON_LIKE_BLOB, {
          status: 200,
          headers: {
            "content-type": "application/octet-stream",
            "content-length": String(10 * 1024 * 1024),
          },
        })
      );

      const res = await callHandler({ storage: "ipfs", url: IPFS_URL });

      expect(res.statusCode).toBe(502);
    });

    it("should stop reading a streamed body past the limit", async () => {
      const chunk = new Uint8Array(64 * 1024);
      let sentChunks = 0;
      const stream = new ReadableStream<Uint8Array>({
        pull(controller) {
          sentChunks++;
          controller.enqueue(chunk);
        },
      });

      stubFetch(blobResponse("application/octet-stream", stream));

      const res = await callHandler({ storage: "ipfs", url: IPFS_URL });

      expect(res.statusCode).toBe(502);
      expect(sentChunks).toBeLessThan(20);
    });
  });

  it("should return 504 when the storage does not answer in time", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockRejectedValue(
          new DOMException("The operation timed out.", "TimeoutError")
        )
    );

    const res = await callHandler({ storage: "ipfs", url: IPFS_URL });

    expect(res.statusCode).toBe(504);
  });
});

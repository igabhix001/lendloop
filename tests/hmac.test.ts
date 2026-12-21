import { describe, expect, it } from "vitest";
import {
  HMAC_HEADERS,
  HMAC_VERSION,
  MAX_WEBHOOK_BODY_BYTES,
  signCanonicalRequest,
  verifySignedPostRequest,
} from "../convex/lib/hmac";

const TEST_SECRET = "lendloop-test-vector-secret-0123456789abcdef";
const OTHER_SECRET = "lendloop-other-direction-secret-fedcba987654";
const FIXED_TS = "1766340000";
const FIXED_NOW_MS = 1766340000 * 1000;
const FIXED_REQ_ID = "req_test_0123456789abcdef";
const FIXED_PATH = "/api/n8n/overdue-loans";
const FIXED_BODY = '{"cursor":null,"limit":50}';
const EXPECTED_BODY_SHA256 =
  "8fd1681d447893acbf2747f8bc64520e719a279807caed0e66c66f1011c0ca40";
const EXPECTED_SIGNATURE =
  "v1=526788d92187f872f46ddd5fcb42e0f048e9c3d481b28a2a7a1da2605832e48f";

async function makeSignedRequest(overrides?: {
  method?: string;
  secret?: string;
  timestamp?: string;
  requestId?: string;
  signPath?: string;
  sendPath?: string;
  query?: string;
  signBody?: string | Uint8Array;
  sendBody?: string | Uint8Array;
  contentType?: string;
  version?: string;
  signatureHeader?: string;
}) {
  const timestamp = overrides?.timestamp ?? FIXED_TS;
  const requestId = overrides?.requestId ?? FIXED_REQ_ID;
  const signPath = overrides?.signPath ?? FIXED_PATH;
  const sendPath = overrides?.sendPath ?? FIXED_PATH;
  const signBody = overrides?.signBody ?? FIXED_BODY;
  const sendBody = overrides?.sendBody ?? FIXED_BODY;
  const method = overrides?.method ?? "POST";

  const signed = await signCanonicalRequest({
    secret: overrides?.secret ?? TEST_SECRET,
    timestamp,
    requestId,
    method: "POST",
    path: signPath,
    rawBody: signBody,
  });

  const bodyInit: BodyInit | undefined =
    method === "GET"
      ? undefined
      : typeof sendBody === "string"
        ? sendBody
        : new Uint8Array(sendBody);

  const req = new Request(`https://example.convex.site${sendPath}${overrides?.query ?? ""}`, {
    method,
    headers: {
      "content-type": overrides?.contentType ?? "application/json",
      [HMAC_HEADERS.version]: overrides?.version ?? HMAC_VERSION,
      [HMAC_HEADERS.timestamp]: timestamp,
      [HMAC_HEADERS.requestId]: requestId,
      [HMAC_HEADERS.signature]: overrides?.signatureHeader ?? signed.signatureHeader,
    },
    body: bodyInit,
  });

  return { req, signed };
}

describe("Canonical HMAC-SHA256 v1 protocol", () => {
  it("matches exact deterministic test vector byte-for-byte", async () => {
    const signed = await signCanonicalRequest({
      secret: TEST_SECRET,
      timestamp: FIXED_TS,
      requestId: FIXED_REQ_ID,
      method: "POST",
      path: FIXED_PATH,
      rawBody: FIXED_BODY,
    });
    expect(signed.bodySha256Hex).toBe(EXPECTED_BODY_SHA256);
    expect(signed.canonical).toBe(
      `v1\n${FIXED_TS}\n${FIXED_REQ_ID}\nPOST\n${FIXED_PATH}\n${EXPECTED_BODY_SHA256}`,
    );
    expect(signed.signatureHeader).toBe(EXPECTED_SIGNATURE);
  });

  it("accepts valid POST at exact +/-300s boundary and utf-8 charset variant", async () => {
    for (const tsOffset of [-300, 0, 300]) {
      const { req } = await makeSignedRequest({
        timestamp: String(Number(FIXED_TS) + tsOffset),
        contentType: "application/json; charset=utf-8",
      });
      const res = await verifySignedPostRequest({
        request: req,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      });
      expect(res.ok).toBe(true);
    }
  });

  it("rejects wrong secret (directional separation)", async () => {
    const { req } = await makeSignedRequest({ secret: OTHER_SECRET });
    expect(
      await verifySignedPostRequest({
        request: req,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 401, code: "INVALID_SIGNATURE" });
  });

  it("rejects tampered body and cross-endpoint signature reuse", async () => {
    const tampered = await makeSignedRequest({
      signBody: FIXED_BODY,
      sendBody: '{"cursor": null, "limit": 50}',
    });
    expect(
      await verifySignedPostRequest({
        request: tampered.req,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 401, code: "INVALID_SIGNATURE" });

    const cross = await makeSignedRequest({
      signPath: "/api/n8n/overdue-loans",
      sendPath: "/api/n8n/reminder-result",
    });
    expect(
      await verifySignedPostRequest({
        request: cross.req,
        secret: TEST_SECRET,
        expectedPath: "/api/n8n/reminder-result",
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 401, code: "INVALID_SIGNATURE" });
  });

  it("rejects past and future expired timestamps (> 300s skew)", async () => {
    for (const tsOffset of [-301, 301]) {
      const { req } = await makeSignedRequest({
        timestamp: String(Number(FIXED_TS) + tsOffset),
      });
      expect(
        await verifySignedPostRequest({
          request: req,
          secret: TEST_SECRET,
          expectedPath: FIXED_PATH,
          nowMs: FIXED_NOW_MS,
        }),
      ).toEqual({ ok: false, status: 401, code: "TIMESTAMP_EXPIRED" });
    }
  });

  it("rejects non-POST, query strings, missing secret, bad headers, and uppercase sig", async () => {
    const getReq = await makeSignedRequest({ method: "GET" });
    expect(
      await verifySignedPostRequest({
        request: getReq.req,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 405, code: "INVALID_METHOD" });

    const withQuery = await makeSignedRequest({ query: "?foo=bar" });
    expect(
      await verifySignedPostRequest({
        request: withQuery.req,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 400, code: "QUERY_NOT_ALLOWED" });

    const noSecret = await makeSignedRequest();
    expect(
      await verifySignedPostRequest({
        request: noSecret.req,
        secret: undefined,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 500, code: "MISSING_SECRET" });

    const badVer = await makeSignedRequest({ version: "v2" });
    expect(
      await verifySignedPostRequest({
        request: badVer.req,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 401, code: "INVALID_VERSION" });

    const badReqId = await makeSignedRequest({ requestId: "short" });
    expect(
      await verifySignedPostRequest({
        request: badReqId.req,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 401, code: "INVALID_REQUEST_ID" });

    const upperSig = await makeSignedRequest({
      signatureHeader: EXPECTED_SIGNATURE.replace(/^v1=/, "v1=").replace(
        /[a-f]/g,
        (c) => c.toUpperCase(),
      ),
    });
    expect(
      await verifySignedPostRequest({
        request: upperSig.req,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 401, code: "INVALID_SIGNATURE_FORMAT" });
  });

  it("rejects unsupported Content-Type, invalid UTF-8, and oversized/spoofed bodies", async () => {
    const wrongType = await makeSignedRequest({ contentType: "text/plain" });
    expect(
      await verifySignedPostRequest({
        request: wrongType.req,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 415, code: "INVALID_CONTENT_TYPE" });

    const badUtf8 = new Uint8Array([0xff, 0xfe, 0x80]);
    const utf8Req = await makeSignedRequest({ signBody: badUtf8, sendBody: badUtf8 });
    expect(
      await verifySignedPostRequest({
        request: utf8Req.req,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 400, code: "INVALID_UTF8" });

    const huge = "x".repeat(MAX_WEBHOOK_BODY_BYTES + 1);
    const oversized = await makeSignedRequest({ signBody: huge, sendBody: huge });
    expect(
      await verifySignedPostRequest({
        request: oversized.req,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 413, code: "PAYLOAD_TOO_LARGE" });

    const spoofed = new Request(`https://example.convex.site${FIXED_PATH}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "content-length": "10",
        [HMAC_HEADERS.version]: HMAC_VERSION,
        [HMAC_HEADERS.timestamp]: FIXED_TS,
        [HMAC_HEADERS.requestId]: FIXED_REQ_ID,
        [HMAC_HEADERS.signature]: EXPECTED_SIGNATURE,
      },
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(MAX_WEBHOOK_BODY_BYTES + 1));
          controller.close();
        },
      }),
      // @ts-expect-error Node fetch streaming request requires duplex: "half"
      duplex: "half",
    });
    expect(
      await verifySignedPostRequest({
        request: spoofed,
        secret: TEST_SECRET,
        expectedPath: FIXED_PATH,
        nowMs: FIXED_NOW_MS,
      }),
    ).toEqual({ ok: false, status: 413, code: "PAYLOAD_TOO_LARGE" });
  });
});

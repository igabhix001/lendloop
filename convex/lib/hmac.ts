/**
 * LendLoop canonical HMAC-SHA256 v1 signing and verification.
 * Uses Web Crypto API so the exact same implementation runs in Convex HTTP actions,
 * Convex internalActions, and Vitest (Node 22+).
 *
 * Canonical string (UTF-8, single LF delimiter, NO trailing newline):
 *   v1\n<unixSeconds>\n<requestId>\n<UPPERCASE_METHOD>\n<exactPath>\n<bodySha256LowerHex>
 */

export const HMAC_VERSION = "v1" as const;
export const MAX_TIMESTAMP_SKEW_SECONDS = 300;
export const MAX_WEBHOOK_BODY_BYTES = 64 * 1024; // 65,536 bytes (64 KiB)
export const MIN_HMAC_SECRET_LENGTH = 32; // >= 32 chars (64 hex chars / 32 random bytes recommended)

export const HMAC_HEADERS = {
  version: "x-lendloop-version",
  timestamp: "x-lendloop-timestamp",
  requestId: "x-lendloop-request-id",
  eventId: "x-lendloop-event-id",
  signature: "x-lendloop-signature",
} as const;

const TIMESTAMP_RE = /^[1-9]\d{9,11}$/;
const REQUEST_ID_RE = /^[A-Za-z0-9_-]{16,64}$/;
const SIGNATURE_RE = /^v1=([0-9a-f]{64})$/;
const CONTENT_LENGTH_RE = /^\d+$/;
const encoder = new TextEncoder();

function bytesToLowerHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i]!.toString(16).padStart(2, "0");
  }
  return out;
}

function lowerHexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/** Fixed-length XOR comparison (no early return) for Web Crypto environments. */
export function constantTimeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

export async function sha256LowerHex(rawBody: Uint8Array): Promise<string> {
  const copy = new Uint8Array(rawBody);
  const digest = await crypto.subtle.digest("SHA-256", copy);
  return bytesToLowerHex(new Uint8Array(digest));
}

export function buildCanonicalString(params: {
  version?: string;
  timestamp: string;
  requestId: string;
  method: string;
  path: string;
  bodySha256Hex: string;
}): string {
  const version = params.version ?? HMAC_VERSION;
  return [
    version,
    params.timestamp,
    params.requestId,
    params.method.toUpperCase(),
    params.path,
    params.bodySha256Hex.toLowerCase(),
  ].join("\n");
}

export async function signCanonicalRequest(params: {
  secret: string;
  timestamp: string;
  requestId: string;
  method: string;
  path: string;
  rawBody: Uint8Array | string;
}): Promise<{ bodySha256Hex: string; canonical: string; signatureHeader: string }> {
  if (!params.secret || params.secret.length < MIN_HMAC_SECRET_LENGTH) {
    throw new Error(`HMAC signing secret must be at least ${MIN_HMAC_SECRET_LENGTH} characters.`);
  }
  const bodyBytes =
    typeof params.rawBody === "string" ? encoder.encode(params.rawBody) : params.rawBody;
  const bodySha256Hex = await sha256LowerHex(bodyBytes);
  const canonical = buildCanonicalString({
    version: HMAC_VERSION,
    timestamp: params.timestamp,
    requestId: params.requestId,
    method: params.method,
    path: params.path,
    bodySha256Hex,
  });
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(params.secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(canonical));
  return {
    bodySha256Hex,
    canonical,
    signatureHeader: `${HMAC_VERSION}=${bytesToLowerHex(new Uint8Array(mac))}`,
  };
}

export type VerifyFailureCode =
  | "MISSING_SECRET"
  | "INVALID_METHOD"
  | "QUERY_NOT_ALLOWED"
  | "INVALID_CONTENT_TYPE"
  | "INVALID_CONTENT_LENGTH"
  | "PAYLOAD_TOO_LARGE"
  | "INVALID_VERSION"
  | "INVALID_TIMESTAMP"
  | "TIMESTAMP_EXPIRED"
  | "INVALID_REQUEST_ID"
  | "INVALID_SIGNATURE_FORMAT"
  | "INVALID_SIGNATURE"
  | "INVALID_UTF8";

export type VerifyResult =
  | { ok: true; timestampSec: number; requestId: string; rawBodyText: string }
  | { ok: false; status: number; code: VerifyFailureCode };

export function isAllowedJsonContentType(value: string | null): boolean {
  if (!value) return false;
  const [mediaType, ...params] = value.split(";").map((part) => part.trim().toLowerCase());
  if (mediaType !== "application/json") return false;
  if (params.length === 0) return true;
  if (params.length > 1) return false;
  return params[0] === "charset=utf-8" || params[0] === 'charset="utf-8"';
}

/** Reads request body incrementally so oversized payloads abort before excessive buffering. */
export async function readBoundedRawBody(
  request: Request,
  maxBytes: number = MAX_WEBHOOK_BODY_BYTES,
): Promise<{ ok: true; bytes: Uint8Array } | { ok: false; status: number; code: VerifyFailureCode }> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const trimmed = contentLengthHeader.trim();
    if (!CONTENT_LENGTH_RE.test(trimmed)) {
      return { ok: false, status: 400, code: "INVALID_CONTENT_LENGTH" };
    }
    const parsedLength = Number(trimmed);
    if (!Number.isSafeInteger(parsedLength) || parsedLength > maxBytes) {
      return { ok: false, status: 413, code: "PAYLOAD_TOO_LARGE" };
    }
  }
  if (!request.body) {
    return { ok: true, bytes: new Uint8Array(0) };
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, status: 413, code: "PAYLOAD_TOO_LARGE" };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes: merged };
}

export async function verifySignedPostRequest(params: {
  request: Request;
  secret: string | undefined;
  expectedPath: string;
  nowMs?: number;
  maxBodyBytes?: number;
}): Promise<VerifyResult> {
  const { request, secret, expectedPath } = params;
  if (!secret || secret.length < MIN_HMAC_SECRET_LENGTH) {
    return { ok: false, status: 500, code: "MISSING_SECRET" };
  }
  if (request.method.toUpperCase() !== "POST") {
    return { ok: false, status: 405, code: "INVALID_METHOD" };
  }
  const url = new URL(request.url);
  if (url.search !== "") {
    return { ok: false, status: 400, code: "QUERY_NOT_ALLOWED" };
  }
  if (!isAllowedJsonContentType(request.headers.get("content-type"))) {
    return { ok: false, status: 415, code: "INVALID_CONTENT_TYPE" };
  }

  // Validate authentication headers BEFORE buffering/reading the request body.
  const version = request.headers.get(HMAC_HEADERS.version);
  if (version !== HMAC_VERSION) {
    return { ok: false, status: 401, code: "INVALID_VERSION" };
  }
  const timestamp = request.headers.get(HMAC_HEADERS.timestamp) ?? "";
  if (!TIMESTAMP_RE.test(timestamp)) {
    return { ok: false, status: 401, code: "INVALID_TIMESTAMP" };
  }
  const timestampSec = Number(timestamp);
  const nowSec = Math.floor((params.nowMs ?? Date.now()) / 1000);
  if (Math.abs(nowSec - timestampSec) > MAX_TIMESTAMP_SKEW_SECONDS) {
    return { ok: false, status: 401, code: "TIMESTAMP_EXPIRED" };
  }
  const requestId = request.headers.get(HMAC_HEADERS.requestId) ?? "";
  if (!REQUEST_ID_RE.test(requestId)) {
    return { ok: false, status: 401, code: "INVALID_REQUEST_ID" };
  }
  const providedHeader = request.headers.get(HMAC_HEADERS.signature) ?? "";
  const match = SIGNATURE_RE.exec(providedHeader);
  if (!match) {
    return { ok: false, status: 401, code: "INVALID_SIGNATURE_FORMAT" };
  }

  const bounded = await readBoundedRawBody(request, params.maxBodyBytes ?? MAX_WEBHOOK_BODY_BYTES);
  if (!bounded.ok) {
    return bounded;
  }

  const signed = await signCanonicalRequest({
    secret,
    timestamp,
    requestId,
    method: "POST",
    path: expectedPath,
    rawBody: bounded.bytes,
  });
  const expectedMatch = SIGNATURE_RE.exec(signed.signatureHeader)!;
  const equal = constantTimeEqualBytes(
    lowerHexToBytes(match[1]!),
    lowerHexToBytes(expectedMatch[1]!),
  );
  if (!equal) {
    return { ok: false, status: 401, code: "INVALID_SIGNATURE" };
  }

  let rawBodyText: string;
  try {
    rawBodyText = new TextDecoder("utf-8", { fatal: true }).decode(bounded.bytes);
  } catch {
    return { ok: false, status: 400, code: "INVALID_UTF8" };
  }
  return { ok: true, timestampSec, requestId, rawBodyText };
}

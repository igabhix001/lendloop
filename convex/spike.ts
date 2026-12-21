import { v, ConvexError } from "convex/values";
import { internalAction, internalMutation, query } from "./_generated/server";
import { HMAC_HEADERS, HMAC_VERSION, signCanonicalRequest } from "./lib/hmac";

/** Public health probe: exposes zero private data. */
export const pingPublic = query({
  args: {},
  returns: v.object({ ok: v.boolean(), service: v.string() }),
  handler: async () => ({ ok: true, service: "lendloop-spike" }),
});

/** Protected auth probe: fails closed when Clerk JWT is absent/invalid. */
export const whoami = query({
  args: {},
  returns: v.object({
    authenticated: v.boolean(),
    tokenIdentifierHashPrefix: v.string(),
    issuer: v.optional(v.string()),
  }),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in required." });
    }
    return {
      authenticated: true,
      tokenIdentifierHashPrefix: identity.tokenIdentifier.slice(0, 12) + "…",
      issuer: identity.issuer,
    };
  },
});

/** Atomic transport replay guard + logical eventId deduplication. */
export const recordSignedSpikeEvent = internalMutation({
  args: {
    requestId: v.string(),
    eventId: v.string(),
    summary: v.string(),
    nowMs: v.number(),
  },
  returns: v.object({
    replayed: v.boolean(),
    duplicate: v.boolean(),
    eventId: v.string(),
  }),
  handler: async (ctx, args) => {
    const existingNonce = await ctx.db
      .query("spikeReplayNonces")
      .withIndex("by_direction_and_request_id", (q) =>
        q.eq("direction", "n8n_to_convex").eq("requestId", args.requestId),
      )
      .unique();
    if (existingNonce) {
      return { replayed: true, duplicate: false, eventId: args.eventId };
    }
    await ctx.db.insert("spikeReplayNonces", {
      direction: "n8n_to_convex",
      requestId: args.requestId,
      expiresAt: args.nowMs + 900_000, // 15m TTL gives margin beyond +/-300s skew
    });

    const existingEvent = await ctx.db
      .query("spikeEvents")
      .withIndex("by_event_id", (q) => q.eq("eventId", args.eventId))
      .unique();
    if (existingEvent) {
      return { replayed: false, duplicate: true, eventId: args.eventId };
    }
    await ctx.db.insert("spikeEvents", {
      eventId: args.eventId,
      summary: args.summary.slice(0, 120),
      createdAt: args.nowMs,
    });
    return { replayed: false, duplicate: false, eventId: args.eventId };
  },
});

/** Outbound Convex -> n8n signed POST spike probe. */
export const sendSignedProbe = internalAction({
  args: {
    eventId: v.string(),
    message: v.string(),
    pathOverride: v.optional(v.string()),
  },
  returns: v.object({
    ok: v.boolean(),
    status: v.number(),
    body: v.string(),
  }),
  handler: async (_ctx, args) => {
    const url = process.env.N8N_SPIKE_WEBHOOK_URL;
    const secret = process.env.CONVEX_TO_N8N_WEBHOOK_SECRET;
    if (!url || !secret) {
      throw new Error("Missing N8N_SPIKE_WEBHOOK_URL or CONVEX_TO_N8N_WEBHOOK_SECRET");
    }
    const parsed = new URL(url);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const requestId = `req_${crypto.randomUUID().replace(/-/g, "")}`;
    const rawBody = JSON.stringify({ eventId: args.eventId, message: args.message });
    const signed = await signCanonicalRequest({
      secret,
      timestamp,
      requestId,
      method: "POST",
      path: args.pathOverride ?? parsed.pathname,
      rawBody,
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(url, {
        method: "POST",
        redirect: "error",
        headers: {
          "content-type": "application/json",
          [HMAC_HEADERS.version]: HMAC_VERSION,
          [HMAC_HEADERS.timestamp]: timestamp,
          [HMAC_HEADERS.requestId]: requestId,
          [HMAC_HEADERS.eventId]: args.eventId,
          [HMAC_HEADERS.signature]: signed.signatureHeader,
        },
        body: rawBody,
        signal: controller.signal,
      });
      const text = await res.text();
      return { ok: res.ok, status: res.status, body: text.slice(0, 500) };
    } finally {
      clearTimeout(timer);
    }
  },
});

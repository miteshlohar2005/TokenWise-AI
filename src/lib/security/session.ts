/**
 * Server-only Anonymous Session Identity (`tokenwise_sid`).
 *
 * Security:
 * - Issues cryptographically random session IDs signed with HMAC-SHA256.
 * - Sets HttpOnly, SameSite=Lax, and production Secure cookie attributes.
 * - Stores only the SHA-256 hash (`sessionIdHash`) in PostgreSQL for ownership checks.
 */
import "server-only";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "tokenwise_sid";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface SessionContext {
  sessionId: string;
  sessionIdHash: string;
  isNew: boolean;
  signedToken: string;
}

function getSessionSigningSecret(): string {
  const explicit = process.env.SESSION_SECRET?.trim();
  if (explicit && explicit.length >= 16) {
    return explicit;
  }

  const supabaseSecret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (supabaseSecret) {
    return createHash("sha256")
      .update(`tokenwise-session:${supabaseSecret}`)
      .digest("hex");
  }

  return "tokenwise-local-dev-session-fallback-key";
}

function signSessionId(sessionId: string): string {
  const hmac = createHmac("sha256", getSessionSigningSecret())
    .update(sessionId)
    .digest("hex");
  return `${sessionId}.${hmac}`;
}

export function hashSessionId(sessionId: string): string {
  return createHash("sha256").update(sessionId).digest("hex");
}

export function verifySignedSessionToken(token: string | undefined | null): string | null {
  if (!token || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [sessionId, providedSig] = parts;
  if (!UUID_V4_REGEX.test(sessionId) || !/^[0-9a-f]{64}$/i.test(providedSig)) {
    return null;
  }

  const expectedSig = createHmac("sha256", getSessionSigningSecret())
    .update(sessionId)
    .digest("hex");

  const providedBuf = Buffer.from(providedSig, "hex");
  const expectedBuf = Buffer.from(expectedSig, "hex");

  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  return timingSafeEqual(providedBuf, expectedBuf) ? sessionId : null;
}

function parseCookieHeader(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = pair.slice(0, eqIndex).trim();
    if (name === SESSION_COOKIE_NAME) {
      const rawVal = pair.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return null;
}

/**
 * Reads an existing verified session ID from a Request or Next.js cookies(),
 * returning null without issuing a new cookie if none is valid.
 */
export async function readVerifiedSession(
  request?: Request
): Promise<{ sessionId: string; sessionIdHash: string } | null> {
  let rawCookie: string | null = null;

  if (request) {
    rawCookie = parseCookieHeader(request.headers.get("cookie"));
  }

  if (!rawCookie) {
    try {
      const cookieStore = await cookies();
      rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
    } catch {
      rawCookie = null;
    }
  }

  const sessionId = verifySignedSessionToken(rawCookie);
  if (!sessionId) {
    return null;
  }

  return {
    sessionId,
    sessionIdHash: hashSessionId(sessionId),
  };
}

/**
 * Resolves the caller's verified anonymous session, or creates a new cryptographically
 * signed session when absent or invalid.
 */
export async function getOrCreateSession(
  request?: Request
): Promise<SessionContext> {
  const existing = await readVerifiedSession(request);
  if (existing) {
    return {
      sessionId: existing.sessionId,
      sessionIdHash: existing.sessionIdHash,
      isNew: false,
      signedToken: signSessionId(existing.sessionId),
    };
  }

  const sessionId = randomUUID();
  return {
    sessionId,
    sessionIdHash: hashSessionId(sessionId),
    isNew: true,
    signedToken: signSessionId(sessionId),
  };
}

export function buildSessionSetCookieHeader(signedToken: string): string {
  const attributes = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(signedToken)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];

  if (process.env.NODE_ENV === "production") {
    attributes.push("Secure");
  }

  return attributes.join("; ");
}

export function isReportOwner(
  reportSessionHash: string | null | undefined,
  callerSessionHash: string | null | undefined
): boolean {
  if (
    !reportSessionHash ||
    !callerSessionHash ||
    !/^[0-9a-f]{64}$/i.test(reportSessionHash) ||
    !/^[0-9a-f]{64}$/i.test(callerSessionHash)
  ) {
    return false;
  }

  const reportBuf = Buffer.from(reportSessionHash.toLowerCase(), "hex");
  const callerBuf = Buffer.from(callerSessionHash.toLowerCase(), "hex");
  return (
    reportBuf.length === callerBuf.length &&
    timingSafeEqual(reportBuf, callerBuf)
  );
}

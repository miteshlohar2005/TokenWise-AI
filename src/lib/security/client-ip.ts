import { createHash } from "node:crypto";
import { headers } from "next/headers";

const TRUSTED_PROXY_HEADERS = new Set([
  "x-vercel-forwarded-for",
  "x-forwarded-for",
  "x-real-ip",
  "cf-connecting-ip",
  "fastly-client-ip",
]);

export { TRUSTED_PROXY_HEADERS };

function hashClientIdentifier(identifier: string): string {
  const salt =
    process.env.RATE_LIMIT_SALT?.trim() ||
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim().slice(0, 16) ||
    "tokenwise-rate-limit";
  return createHash("sha256")
    .update(`${salt}:${identifier}`)
    .digest("hex")
    .slice(0, 24);
}

export function isValidIP(ip: string): boolean {
  const trimmed = ip.trim();
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
  const ipv6Regex = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/;

  if (ipv4Regex.test(trimmed)) {
    const parts = trimmed.split(".").map(Number);
    return parts.every((p) => p >= 0 && p <= 255);
  }

  return ipv6Regex.test(trimmed);
}

function extractRightmostValidIP(headerValue: string | null): string | null {
  if (!headerValue) return null;
  const parts = headerValue
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  for (let i = parts.length - 1; i >= 0; i--) {
    if (isValidIP(parts[i])) {
      return parts[i];
    }
  }
  return null;
}

export interface ClientIPResult {
  ipHash: string;
  error?: string;
}

export async function getClientIP(): Promise<ClientIPResult> {
  try {
    const headersList = await headers();
    const runningOnVercel = process.env.VERCEL === "1";
    const trustProxyHeaders = process.env.TRUST_PROXY_HEADERS === "true";

    let resolvedIp: string | null = null;

    if (runningOnVercel) {
      // Platform-managed Vercel edge header takes precedence over generic headers
      resolvedIp = extractRightmostValidIP(headersList.get("x-vercel-forwarded-for"));
      if (!resolvedIp) {
        const cfIp = headersList.get("cf-connecting-ip")?.trim() || null;
        const realIp = headersList.get("x-real-ip")?.trim() || null;
        if (cfIp && isValidIP(cfIp)) {
          resolvedIp = cfIp;
        } else if (realIp && isValidIP(realIp)) {
          resolvedIp = realIp;
        } else {
          resolvedIp = extractRightmostValidIP(headersList.get("x-forwarded-for"));
        }
      }
    } else if (trustProxyHeaders) {
      // When behind an explicitly trusted reverse proxy, use rightmost untrusted hop
      resolvedIp = extractRightmostValidIP(headersList.get("x-forwarded-for"));
      if (!resolvedIp) {
        const realIp = headersList.get("x-real-ip")?.trim() || null;
        if (realIp && isValidIP(realIp)) {
          resolvedIp = realIp;
        }
      }
    }

    // Without a verified trusted proxy, never let spoofable forwarded headers split rate-limit buckets
    const bucketKey =
      !resolvedIp || resolvedIp === "::1" || resolvedIp === "127.0.0.1"
        ? "direct-client"
        : resolvedIp;

    return { ipHash: hashClientIdentifier(bucketKey) };
  } catch {
    return {
      ipHash: hashClientIdentifier("direct-client"),
      error: "Failed to resolve client IP",
    };
  }
}

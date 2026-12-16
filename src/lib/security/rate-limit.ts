import { getRedisClient } from "./redis";
import type { RateLimitResult } from "./types";

export interface RateLimitConfig {
  maxRequests: number;
  windowSeconds: number;
}

function getDefaultRateLimitConfig(): RateLimitConfig {
  const maxRequests = Number(process.env.AI_RATE_LIMIT_REQUESTS);
  const windowSeconds = Number(process.env.AI_RATE_LIMIT_WINDOW_SECONDS);
  return {
    maxRequests: Number.isFinite(maxRequests) && maxRequests > 0 ? maxRequests : 5,
    windowSeconds: Number.isFinite(windowSeconds) && windowSeconds > 0 ? windowSeconds : 60,
  };
}

const ATOMIC_RATE_LIMIT_LUA = `
  local key = KEYS[1]
  local window_ms = tonumber(ARGV[1])

  local current = redis.call('INCR', key)
  if current == 1 then
    redis.call('PEXPIRE', key, window_ms)
  end

  local ttl = redis.call('PTTL', key)
  if ttl < 0 then
    redis.call('PEXPIRE', key, window_ms)
    ttl = window_ms
  end

  return {current, ttl}
`;

function failClosedResult(windowSeconds: number): RateLimitResult {
  return {
    allowed: false,
    remaining: 0,
    resetTime: Date.now() + windowSeconds * 1000,
    retryAfter: Math.max(1, windowSeconds),
    unavailable: true,
  };
}

export async function checkRateLimit(
  ipHash: string,
  config: RateLimitConfig = getDefaultRateLimitConfig()
): Promise<RateLimitResult> {
  const redis = getRedisClient();
  if (!redis) {
    return failClosedResult(config.windowSeconds);
  }

  const windowMs = config.windowSeconds * 1000;
  const bucket = Math.floor(Date.now() / windowMs);
  const key = `rl:${ipHash}:${bucket}`;

  try {
    const rawResult = await redis.eval(ATOMIC_RATE_LIMIT_LUA, 1, key, windowMs);
    if (!Array.isArray(rawResult) || rawResult.length < 2) {
      return failClosedResult(config.windowSeconds);
    }

    const currentCount = Number(rawResult[0]);
    const parsedTtlMs = Number(rawResult[1]);

    if (!Number.isFinite(currentCount) || currentCount <= 0) {
      return failClosedResult(config.windowSeconds);
    }

    const effectiveTtlMs =
      Number.isFinite(parsedTtlMs) && parsedTtlMs > 0 ? parsedTtlMs : windowMs;
    const remaining = Math.max(0, config.maxRequests - currentCount);
    const resetTime = Date.now() + effectiveTtlMs;

    if (currentCount > config.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetTime,
        retryAfter: Math.max(1, Math.ceil(effectiveTtlMs / 1000)),
      };
    }

    return {
      allowed: true,
      remaining,
      resetTime,
      retryAfter: 0,
    };
  } catch {
    return failClosedResult(config.windowSeconds);
  }
}

export async function checkRateLimitSimple(
  ipHash: string,
  identifier: string
): Promise<RateLimitResult> {
  return checkRateLimit(`${ipHash}:${identifier}`, {
    maxRequests: 5,
    windowSeconds: 60,
  });
}

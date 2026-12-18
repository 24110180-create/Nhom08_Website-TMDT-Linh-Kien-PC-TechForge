import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
  backend: "upstash" | "memory";
}

interface MemoryBucket {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  memoryBuckets?: Map<string, MemoryBucket>;
  upstashLimiters?: Map<string, Ratelimit>;
};

const memoryBuckets =
  globalForRateLimit.memoryBuckets ?? new Map<string, MemoryBucket>();
if (!globalForRateLimit.memoryBuckets) {
  globalForRateLimit.memoryBuckets = memoryBuckets;
}

const upstashLimiters =
  globalForRateLimit.upstashLimiters ?? new Map<string, Ratelimit>();
if (!globalForRateLimit.upstashLimiters) {
  globalForRateLimit.upstashLimiters = upstashLimiters;
}

function getUpstashLimiter(limit: number, windowSeconds: number): Ratelimit | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const cacheKey = `${limit}:${windowSeconds}`;
  const existing = upstashLimiters.get(cacheKey);
  if (existing) return existing;

  const redis = new Redis({ url, token });
  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
    analytics: true,
    prefix: "techforge:rl",
  });

  upstashLimiters.set(cacheKey, limiter);
  return limiter;
}

function checkMemoryRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): RateLimitResult {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const cutoff = now - windowMs;

  const bucket = memoryBuckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    memoryBuckets.set(key, bucket);
    return {
      success: false,
      limit,
      remaining: 0,
      reset: oldest + windowMs,
      backend: "memory",
    };
  }

  bucket.timestamps.push(now);
  memoryBuckets.set(key, bucket);
  return {
    success: true,
    limit,
    remaining: Math.max(0, limit - bucket.timestamps.length),
    reset: now + windowMs,
    backend: "memory",
  };
}

/**
 * Checks rate limit using Upstash Redis if configured, falling back to an in-memory sliding window.
 */
export async function checkRateLimit(
  identifier: string,
  options: { limit?: number; windowSeconds?: number } = {},
): Promise<RateLimitResult> {
  const limit = options.limit ?? 30;
  const windowSeconds = options.windowSeconds ?? 60;

  const upstash = getUpstashLimiter(limit, windowSeconds);
  if (upstash) {
    try {
      const res = await upstash.limit(identifier);
      return {
        success: res.success,
        limit: res.limit,
        remaining: res.remaining,
        reset: res.reset,
        backend: "upstash",
      };
    } catch (error) {
      console.warn(
        "[RateLimit] Upstash failed, falling back to in-memory:",
        error,
      );
    }
  }

  return checkMemoryRateLimit(identifier, limit, windowSeconds);
}

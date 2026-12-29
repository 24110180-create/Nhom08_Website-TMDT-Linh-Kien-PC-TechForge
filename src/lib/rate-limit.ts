import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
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
      allowed: false,
      limit,
      remaining: 0,
      resetAtMs: oldest + windowMs,
      backend: "memory",
    };
  }

  bucket.timestamps.push(now);
  memoryBuckets.set(key, bucket);
  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - bucket.timestamps.length),
    resetAtMs: now + windowMs,
    backend: "memory",
  };
}

/**
 * Giới hạn tần suất request (sliding window): dùng Upstash Redis nếu cấu hình,
 * tự động fallback sang bộ nhớ tiến trình khi chạy local dev.
 */
export async function checkRateLimit(
  key: string,
  limit = 30,
  windowSeconds = 60,
): Promise<RateLimitResult> {
  const upstash = getUpstashLimiter(limit, windowSeconds);
  if (upstash) {
    try {
      const res = await upstash.limit(key);
      return {
        allowed: res.success,
        limit: res.limit,
        remaining: res.remaining,
        resetAtMs: res.reset,
        backend: "upstash",
      };
    } catch (error) {
      console.warn("[RateLimit] Upstash lỗi, chuyển về memory fallback:", error);
    }
  }

  return checkMemoryRateLimit(key, limit, windowSeconds);
}

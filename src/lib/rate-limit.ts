import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
}

interface MemoryBucket {
  count: number;
  resetAtMs: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();
const upstashLimiters = new Map<string, Ratelimit>();

function getUpstashLimiter(limit: number, windowSeconds: number): Ratelimit | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  const cacheKey = `${limit}:${windowSeconds}`;
  const existing = upstashLimiters.get(cacheKey);
  if (existing) return existing;

  const redis = new Redis({ url, token });
  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
    prefix: "techforge:rl",
  });
  upstashLimiters.set(cacheKey, limiter);
  return limiter;
}

function checkInMemoryRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): RateLimitResult {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const existing = memoryBuckets.get(key);

  if (!existing || existing.resetAtMs <= now) {
    const resetAtMs = now + windowMs;
    memoryBuckets.set(key, { count: 1, resetAtMs });
    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - 1),
      resetAtMs,
    };
  }

  existing.count += 1;
  const allowed = existing.count <= limit;
  return {
    allowed,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetAtMs: existing.resetAtMs,
  };
}

/**
 * Giới hạn tần suất request bằng Upstash Redis (nếu cấu hình) hoặc fallback In-Memory sliding window.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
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
      };
    } catch {
      // Fallback sang bộ đếm local nếu Redis tạm mất kết nối
    }
  }

  return checkInMemoryRateLimit(key, limit, windowSeconds);
}

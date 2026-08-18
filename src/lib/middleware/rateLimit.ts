/**
 * In-Memory Token-Bucket Rate Limiter for Saon AI
 * Protects auth and file upload endpoints from abuse.
 */

interface RateLimitStore {
  count: number;
  resetTime: number;
}

const ratesStore = new Map<string, RateLimitStore>();

export function checkRateLimit(
  identifier: string,
  maxRequests: number = 10,
  windowMs: number = 60 * 1000
): { success: boolean; limit: number; remaining: number; reset: number } {
  const now = Date.now();
  const key = identifier;

  const current = ratesStore.get(key);

  if (!current || now > current.resetTime) {
    ratesStore.set(key, {
      count: 1,
      resetTime: now + windowMs
    });
    return {
      success: true,
      limit: maxRequests,
      remaining: maxRequests - 1,
      reset: now + windowMs
    };
  }

  if (current.count >= maxRequests) {
    return {
      success: false,
      limit: maxRequests,
      remaining: 0,
      reset: current.resetTime
    };
  }

  current.count += 1;
  return {
    success: true,
    limit: maxRequests,
    remaining: maxRequests - current.count,
    reset: current.resetTime
  };
}

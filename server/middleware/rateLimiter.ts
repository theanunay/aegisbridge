import type { NextFunction, Request, Response } from "express";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

/**
 * Creates a memory-bounded sliding-window rate limiter keyed by client IP.
 */
export function createRateLimiter(maxRequests = 30, windowMs = 60_000) {
  const buckets = new Map<string, RateLimitBucket>();

  const pruneExpired = (now: number) => {
    if (buckets.size < 500) return;
    for (const [key, bucket] of buckets.entries()) {
      if (now > bucket.resetAt) buckets.delete(key);
    }
  };

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || "local";
    const now = Date.now();
    pruneExpired(now);

    const existing = buckets.get(key);
    if (!existing || now > existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (existing.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: "Too many triage requests. Please wait a moment before retrying.",
      });
    }

    existing.count += 1;
    return next();
  };
}

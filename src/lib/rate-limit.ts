interface RateLimitEntry {
  timestamps: number[];
}

const store = new Map<string, RateLimitEntry>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export function checkRateLimit(
  key: string,
  limit: number = 30,
  windowMs: number = 60_000,
  now: number = Date.now()
): RateLimitResult {
  const cutoff = now - windowMs;
  const existing = store.get(key) ?? { timestamps: [] };
  const validTimestamps = existing.timestamps.filter((t) => t > cutoff);

  if (validTimestamps.length >= limit) {
    store.set(key, { timestamps: validTimestamps });
    const oldest = validTimestamps[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      resetAt: oldest + windowMs
    };
  }

  validTimestamps.push(now);
  store.set(key, { timestamps: validTimestamps });
  return {
    allowed: true,
    remaining: Math.max(0, limit - validTimestamps.length),
    resetAt: now + windowMs
  };
}

export function clearRateLimitStore() {
  store.clear();
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "unknown";
}

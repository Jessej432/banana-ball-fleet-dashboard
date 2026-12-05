/** In-process PIN unlock rate limit (per client key). */

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;

type Bucket = {
  fails: number;
  windowStart: number;
  lockedUntil: number;
};

const buckets = new Map<string, Bucket>();

export function unlockClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return `ip:${first}`;
  }
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return `ip:${real}`;
  return "ip:unknown";
}

export function checkUnlockAllowed(
  key: string,
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket) return { ok: true };

  if (bucket.lockedUntil > now) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.lockedUntil - now) / 1000)),
    };
  }

  if (now - bucket.windowStart > WINDOW_MS) {
    buckets.delete(key);
    return { ok: true };
  }

  if (bucket.fails >= MAX_FAILS) {
    bucket.lockedUntil = now + LOCK_MS;
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil(LOCK_MS / 1000)),
    };
  }

  return { ok: true };
}

export function recordUnlockFailure(key: string): {
  locked: boolean;
  retryAfterSec: number;
} {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || now - bucket.windowStart > WINDOW_MS) {
    bucket = { fails: 0, windowStart: now, lockedUntil: 0 };
    buckets.set(key, bucket);
  }
  bucket.fails += 1;
  if (bucket.fails >= MAX_FAILS) {
    bucket.lockedUntil = now + LOCK_MS;
    return { locked: true, retryAfterSec: Math.ceil(LOCK_MS / 1000) };
  }
  return { locked: false, retryAfterSec: 0 };
}

export function clearUnlockFailures(key: string): void {
  buckets.delete(key);
}

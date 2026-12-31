// ── Minimal in-memory fixed-window rate limiter ── used by the
// forgot-password request endpoint to cap OTP emails per address. Deliberately
// dependency-free (express-rate-limit keys by IP; we key by the entered
// email). State lives in-process: a server restart clears the counters, which
// is acceptable for abuse protection on a single-instance deployment.

interface WindowEntry {
  count: number;
  resetAt: number; // epoch ms when the window ends
}

export class FixedWindowRateLimiter {
  private readonly windows = new Map<string, WindowEntry>();

  constructor(
    private readonly maxHits: number,
    private readonly windowMs: number
  ) {}

  /** Register a hit for `key`. Returns true when the hit is allowed, false
   *  when the key has exhausted its window. Expired windows are replaced on
   *  touch and pruned in bulk once the map grows, so memory stays bounded. */
  consume(key: string): boolean {
    const now = Date.now();

    if (this.windows.size > 10_000) {
      for (const [k, entry] of this.windows) {
        if (entry.resetAt <= now) this.windows.delete(k);
      }
    }

    const entry = this.windows.get(key);
    if (!entry || entry.resetAt <= now) {
      this.windows.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }

    if (entry.count >= this.maxHits) {
      return false;
    }

    entry.count += 1;
    return true;
  }
}

import { HttpException, HttpStatus } from '@nestjs/common';

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60_000;
const MAX_TRACKED_ACCOUNTS = 10_000;

/**
 * Limits password guesses per account, whatever the client IP. Kept in memory:
 * counters are per API process and reset when it restarts.
 */
export class LoginAttempts {
  private readonly attempts = new Map<
    string,
    { count: number; expiresAt: number }
  >();

  /** Counts an attempt before the password check, so parallel guesses count. */
  register(email: string, now = Date.now()): void {
    let entry = this.attempts.get(email);
    if (!entry || entry.expiresAt <= now) {
      this.attempts.delete(email);
      this.makeRoom(now);
      entry = { count: 0, expiresAt: now + WINDOW_MS };
      this.attempts.set(email, entry);
    }
    if (entry.count >= MAX_ATTEMPTS) {
      throw new HttpException(
        'Too many login attempts',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    entry.count += 1;
  }

  clear(email: string): void {
    this.attempts.delete(email);
  }

  private makeRoom(now: number): void {
    if (this.attempts.size < MAX_TRACKED_ACCOUNTS) return;
    // Entries are in expiry order: the window is fixed and starts on insertion.
    for (const [email, entry] of this.attempts) {
      if (entry.expiresAt > now && this.attempts.size < MAX_TRACKED_ACCOUNTS) {
        break;
      }
      this.attempts.delete(email);
    }
  }
}

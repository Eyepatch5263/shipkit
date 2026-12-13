import { afterEach, describe, expect, it, vi } from 'vitest';
import { rateLimit, requestKey } from '../src/lib/server/rate-limit';

afterEach(() => vi.useRealTimers());

describe('process-local request budgets', () => {
  it('scopes client keys by endpoint', () => {
    const headers = new Headers({ 'x-forwarded-for': '203.0.113.12, 192.0.2.10' });
    expect(requestKey(headers, 'pagespeed')).toBe('pagespeed:192.0.2.10');
    expect(requestKey(headers, 'inspect')).toBe('inspect:192.0.2.10');
  });

  it('limits within a window and permits requests after expiry', () => {
    vi.useFakeTimers();
    const key = `test:${Date.now()}:${Math.random()}`;
    expect(rateLimit(key, 2, 1000).allowed).toBe(true);
    expect(rateLimit(key, 2, 1000).allowed).toBe(true);
    expect(rateLimit(key, 2, 1000).allowed).toBe(false);
    vi.advanceTimersByTime(1001);
    expect(rateLimit(key, 2, 1000).allowed).toBe(true);
  });
});

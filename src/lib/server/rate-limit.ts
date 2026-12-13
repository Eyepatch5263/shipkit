type WindowState = { start: number; expiresAt: number; count: number };

const MAX_ENTRIES = 10_000;
const windows = new Map<string, WindowState>();
let calls = 0;

function prune(now: number, enforceCap = false) {
  calls += 1;
  if (!enforceCap && calls % 128 !== 0) return;

  for (const [key, state] of windows) {
    if (now >= state.expiresAt) windows.delete(key);
  }

  // Keep this in-process fallback bounded under bursts of unique client keys.
  // On saturation, evict the oldest entries; this remains best-effort, not shared state.
  while (windows.size >= MAX_ENTRIES) {
    const oldest = windows.keys().next();
    if (oldest.done) break;
    windows.delete(oldest.value);
  }
}

export function rateLimit(key: string, limit = 20, windowMs = 60_000) {
  const now = Date.now();
  const current = windows.get(key);
  if (!current || now >= current.expiresAt) {
    prune(now, windows.size >= MAX_ENTRIES);
    windows.set(key, { start: now, expiresAt: now + windowMs, count: 1 });
    return { allowed: true, remaining: limit - 1 };
  }
  if (current.count >= limit) return { allowed: false, remaining: 0 };
  current.count += 1;
  return { allowed: true, remaining: limit - current.count };
}

export function requestKey(headers: Headers, scope = 'default') {
  const forwarded = headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
  const client = forwarded || headers.get('x-real-ip') || 'unknown';
  return `${scope}:${client}`;
}

type CachedRequest = { expiresAt: number; pending: Promise<unknown> };
const requests = new Map<string, CachedRequest>();
const TTL_MS = 2 * 60_000;
const MAX_ENTRIES = 256;

/** Coalesce same-key concurrent/retried API work in this server process. */
export function runIdempotent<T>(key: string | undefined, operation: () => Promise<T>, now = Date.now()): Promise<T> {
  if (!key || !/^[\w-]{16,128}$/.test(key)) return operation();
  for (const [existingKey, value] of requests) if (value.expiresAt <= now) requests.delete(existingKey);
  const cached = requests.get(key);
  if (cached) return cached.pending as Promise<T>;
  while (requests.size >= MAX_ENTRIES) requests.delete(requests.keys().next().value!);
  const pending = operation();
  requests.set(key, { expiresAt: now + TTL_MS, pending });
  pending.catch(() => { if (requests.get(key)?.pending === pending) requests.delete(key); });
  return pending;
}

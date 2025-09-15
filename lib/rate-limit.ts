const bucketStore: Map<string, { count: number; resetAt: number }> = new Map();

function getKey(ip: string, route: string): string {
  return `${ip}:${route}`;
}

export function getClientIp(request: Request): string {
  const xf = request.headers.get('x-forwarded-for') || '';
  const ip = xf.split(',')[0].trim() || request.headers.get('x-real-ip') || '127.0.0.1';
  return ip;
}

export function rateLimit({ key, limit = 10, windowMs = 60_000 }: { key: string; limit?: number; windowMs?: number }) {
  const now = Date.now();
  const entry = bucketStore.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  bucketStore.set(key, entry);
  const remaining = Math.max(0, limit - entry.count);
  const allowed = entry.count <= limit;
  const retryAfter = allowed ? 0 : Math.ceil((entry.resetAt - now) / 1000);
  return { allowed, remaining, retryAfter, resetAt: entry.resetAt };
}

export function buildRateLimitKey(request: Request, route: string): string {
  const ip = getClientIp(request);
  return getKey(ip, route);
}



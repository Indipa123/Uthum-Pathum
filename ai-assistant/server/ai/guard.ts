import type { H3Event } from 'h3'

// In-memory sliding-window rate limiter, keyed by client IP and route.
// Good enough for a single server instance; move to Redis/Upstash when running several.
const hits = new Map<string, number[]>()

export function enforceRateLimit(event: H3Event, route: string, limit: number, windowMs = 60_000) {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const key = route + ':' + ip
  const now = Date.now()
  const recent = (hits.get(key) || []).filter(time => now - time < windowMs)
  if (recent.length >= limit) {
    setResponseHeader(event, 'Retry-After', Math.ceil((recent[0] + windowMs - now) / 1000))
    throw createError({ statusCode: 429, statusMessage: 'Too many requests. Please wait a moment and try again.' })
  }
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) {
    for (const [stale, times] of hits) if (!times.some(time => now - time < windowMs)) hits.delete(stale)
  }
}

// One structured log line per AI request: tokens, latency and tool timings.
export function logAiUsage(entry: Record<string, unknown>) {
  console.info('[ai-assistant]', JSON.stringify({ at: new Date().toISOString(), ...entry }))
}

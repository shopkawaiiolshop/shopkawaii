// Cloudflare Pages Function: GET /api/kurs
// Mengambil kurs CNY & THB ke IDR, di-cache 6 jam di edge Cloudflare.

interface Ctx {
  request: Request
  waitUntil: (p: Promise<unknown>) => void
}

export const onRequestGet = async (ctx: Ctx): Promise<Response> => {
  const cache = (caches as unknown as { default: Cache }).default
  const key = new Request(new URL('/api/kurs', ctx.request.url).toString())
  const hit = await cache.match(key)
  if (hit) return hit

  const r = await fetch('https://open.er-api.com/v6/latest/IDR')
  if (!r.ok) return new Response(JSON.stringify({ error: 'gagal ambil kurs' }), { status: 502 })
  const j = (await r.json()) as { rates: Record<string, number> }
  const body = {
    cny: Math.round(1 / j.rates.CNY),
    thb: Math.round((1 / j.rates.THB) * 100) / 100,
    sumber: 'open.er-api.com',
    waktu: new Date().toISOString(),
  }
  const res = new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=21600' },
  })
  ctx.waitUntil(cache.put(key, res.clone()))
  return res
}

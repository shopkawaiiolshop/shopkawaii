// Cloudflare Worker: menyajikan aplikasi (folder dist) + endpoint GET /api/kurs.
// Aset statis & fallback SPA diatur di wrangler.jsonc; Worker ini hanya jalan untuk /api/*.

interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> }
}

interface Ctx {
  waitUntil: (p: Promise<unknown>) => void
}

async function kurs(req: Request, ctx: Ctx): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default
  const key = new Request(new URL('/api/kurs', req.url).toString())
  const hit = await cache.match(key)
  if (hit) return hit

  const r = await fetch('https://open.er-api.com/v6/latest/IDR')
  if (!r.ok) return Response.json({ error: 'gagal ambil kurs' }, { status: 502 })
  const j = (await r.json()) as { rates: Record<string, number> }
  const res = Response.json(
    {
      cny: Math.round(1 / j.rates.CNY),
      thb: Math.round((1 / j.rates.THB) * 100) / 100,
      sumber: 'open.er-api.com',
      waktu: new Date().toISOString(),
    },
    { headers: { 'cache-control': 'public, max-age=21600' } },
  )
  ctx.waitUntil(cache.put(key, res.clone()))
  return res
}

export default {
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(req.url)
    if (url.pathname === '/api/kurs' && req.method === 'GET') return kurs(req, ctx)
    if (url.pathname.startsWith('/api/')) return Response.json({ error: 'not found' }, { status: 404 })
    return env.ASSETS.fetch(req)
  },
}

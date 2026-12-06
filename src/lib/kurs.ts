export interface KursTerbaru {
  cny: number // 1 CNY = x IDR
  thb: number // 1 THB = x IDR
  sumber: string
}

/** Ambil kurs terbaru. Coba Cloudflare Function (/api/kurs) dulu, lalu langsung ke API publik. */
export async function ambilKurs(): Promise<KursTerbaru> {
  try {
    const r = await fetch('/api/kurs')
    if (r.ok && r.headers.get('content-type')?.includes('json')) {
      const j = await r.json()
      if (j.cny && j.thb) return j
    }
  } catch {
    /* lanjut ke fallback */
  }
  const r = await fetch('https://open.er-api.com/v6/latest/IDR')
  if (!r.ok) throw new Error('Gagal mengambil kurs')
  const j = await r.json()
  return { cny: Math.round(1 / j.rates.CNY), thb: Math.round((1 / j.rates.THB) * 100) / 100, sumber: 'open.er-api.com' }
}

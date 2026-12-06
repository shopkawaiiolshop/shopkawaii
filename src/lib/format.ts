import type { MataUang } from './types'

const idr = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const dec = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })

export function rp(n: number | null | undefined): string {
  const v = Number(n) || 0
  return (v < 0 ? '-Rp' : 'Rp') + idr.format(Math.abs(Math.round(v)))
}

export function angka(n: number | null | undefined): string {
  return dec.format(Number(n) || 0)
}

export function persen(n: number): string {
  if (!isFinite(n)) return '–'
  return dec.format(Math.round(n * 10) / 10) + '%'
}

export const simbol: Record<MataUang, string> = { IDR: 'Rp', CNY: '¥', THB: '฿' }

export function uang(n: number, mu: MataUang): string {
  if (mu === 'IDR') return rp(n)
  return simbol[mu] + dec.format(Number(n) || 0)
}

/** Ubah teks ketikan format Indonesia ("75.000,5") menjadi angka. */
export function parseAngka(s: string): number {
  if (!s) return 0
  const clean = s.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')
  const v = parseFloat(clean)
  return isNaN(v) ? 0 : v
}

/** Format teks saat diketik: titik ribuan, koma desimal. */
export function formatKetik(s: string): string {
  const raw = s.replace(/[^\d,]/g, '')
  const [int, ...rest] = raw.split(',')
  const intFmt = int ? idr.format(parseInt(int, 10)) : rest.length ? '0' : ''
  return rest.length ? `${intFmt},${rest.join('').slice(0, 2)}` : intFmt
}

export function tglJam(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function tgl(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

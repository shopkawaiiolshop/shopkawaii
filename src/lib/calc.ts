import type { LiveOrder, MataUang, Settings } from './types'

export function kursDari(s: Settings, mu: MataUang): number {
  if (mu === 'CNY') return s.kurs_cny
  if (mu === 'THB') return s.kurs_thb
  return 1
}

/** Bulatkan ke atas ke kelipatan (default Rp1.000). */
export function bulatkan(n: number, kelipatan = 1000): number {
  if (n <= 0) return 0
  return Math.ceil(n / kelipatan) * kelipatan
}

export function saranHargaJual(modal: number, markupPct: number): number {
  return bulatkan(modal * (1 + markupPct / 100))
}

export type ModeAdmin = 'live' | 'penuh' | 'tanpa'

/** Potongan admin Shopee: saat live hanya dari checkout (mis. Rp10rb), sisanya transfer langsung. */
export function potonganAdmin(s: Settings, hargaJual: number, mode: ModeAdmin): number {
  if (mode === 'tanpa') return 0
  const basis = mode === 'live' ? Math.min(s.checkout_shopee, hargaJual) : hargaJual
  return (basis * s.admin_shopee_pct) / 100
}

export interface Laba {
  untung: number
  pctModal: number // untung / modal
  pctJual: number // untung / harga jual (margin)
}

export function laba(modal: number, hargaJual: number, admin = 0): Laba {
  const untung = hargaJual - modal - admin
  return {
    untung,
    pctModal: modal > 0 ? (untung / modal) * 100 : NaN,
    pctJual: hargaJual > 0 ? (untung / hargaJual) * 100 : NaN,
  }
}

export interface FeeJastip {
  persen: number
  perItem: number
}

export interface RekapPembeli {
  customer_id: string
  items: LiveOrder[]
  qty: number
  subtotal: number
  fee: number
  total: number
  checkout: number
  transfer: number
  admin: number
  modal: number
  untung: number
}

export function rekapPembeli(
  customer_id: string,
  items: LiveOrder[],
  fee: FeeJastip,
  s: Settings,
): RekapPembeli {
  const qty = items.reduce((a, o) => a + o.qty, 0)
  const subtotal = items.reduce((a, o) => a + o.harga * o.qty, 0)
  const modal = items.reduce((a, o) => a + o.modal * o.qty, 0)
  const feeTotal = Math.round((subtotal * fee.persen) / 100 + fee.perItem * qty)
  const total = subtotal + feeTotal
  const checkout = Math.min(s.checkout_shopee, total)
  const transfer = total - checkout
  const admin = (checkout * s.admin_shopee_pct) / 100
  return {
    customer_id,
    items,
    qty,
    subtotal,
    fee: feeTotal,
    total,
    checkout,
    transfer,
    admin,
    modal,
    untung: total - modal - admin,
  }
}

/** Berat volume udara (cm) = p × l × t / 6000 → kg */
export function beratVolume(p: number, l: number, t: number, pembagi = 6000): number {
  if (!p || !l || !t) return 0
  return (p * l * t) / pembagi
}

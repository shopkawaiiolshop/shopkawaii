import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { db } from './db'
import { ambilKurs } from './kurs'
import { hitungBagasi, MASKAPAI_DEFAULT } from './maskapai'
import type { Settings } from './types'

const FALLBACK: Settings = {
  id: 1, kurs_cny: 2250, kurs_thb: 470, kurs_updated_at: null, admin_shopee_pct: 10, checkout_shopee: 10000,
  jastip_persen: 0, jastip_per_item: 0, markup_default_pct: 40, cargo_cn_per_kg: 45000,
  maskapai_aktif: 'transnusa', bagasi_kg_aktif: 20, maskapai: MASKAPAI_DEFAULT, rekening: '',
}

interface Ctx {
  s: Settings
  simpan: (patch: Partial<Settings>) => Promise<void>
  perbaruiKurs: () => Promise<void>
  /** Tarif cargo Thailand efektif Rp/kg dari maskapai & berat bagasi aktif */
  tarifTH: number
}

const SettingsCtx = createContext<Ctx>(null as any)

function normalisasi(row: any): Settings {
  const s = { ...FALLBACK, ...(row || {}) }
  for (const k of Object.keys(FALLBACK) as (keyof Settings)[]) {
    if (typeof FALLBACK[k] === 'number' && s[k] != null) (s as any)[k] = Number(s[k])
  }
  if (!Array.isArray(s.maskapai) || s.maskapai.length === 0) s.maskapai = MASKAPAI_DEFAULT
  return s
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Settings>(FALLBACK)

  const load = useCallback(async () => {
    const row = await db.get<Settings>('settings', 1).catch(() => null)
    setS(normalisasi(row))
    return normalisasi(row)
  }, [])

  const simpan = useCallback(async (patch: Partial<Settings>) => {
    const row = await db.update<Settings>('settings', 1, { ...patch, updated_at: new Date().toISOString() })
    setS(normalisasi(row))
  }, [])

  const perbaruiKurs = useCallback(async () => {
    const k = await ambilKurs()
    await simpan({ kurs_cny: k.cny, kurs_thb: k.thb, kurs_updated_at: new Date().toISOString() })
  }, [simpan])

  useEffect(() => {
    load().then((cur) => {
      // perbarui kurs otomatis sekali sehari
      const umur = cur.kurs_updated_at ? Date.now() - new Date(cur.kurs_updated_at).getTime() : Infinity
      if (umur > 24 * 3600 * 1000) perbaruiKurs().catch(() => {})
    })
    return db.subscribe(['settings'], load)
  }, [load, perbaruiKurs])

  const m = s.maskapai.find((x) => x.id === s.maskapai_aktif) || s.maskapai[0]
  const tarifTH = m ? Math.round(hitungBagasi(m, s.bagasi_kg_aktif).perKg) : 0

  return <SettingsCtx.Provider value={{ s, simpan, perbaruiKurs, tarifTH }}>{children}</SettingsCtx.Provider>
}

export const useSettings = () => useContext(SettingsCtx)

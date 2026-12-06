import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { MASKAPAI_DEFAULT } from './maskapai'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Domain email "bayangan": user cukup ketik username, aplikasi menambahkan @domain ini. */
export const DOMAIN_LOGIN = 'shopkawaii.app'

export function keEmail(username: string): string {
  const u = username.trim().toLowerCase()
  return u.includes('@') ? u : `${u}@${DOMAIN_LOGIN}`
}

export function keUsername(email?: string | null): string {
  if (!email) return ''
  return email.endsWith('@' + DOMAIN_LOGIN) ? email.slice(0, -(DOMAIN_LOGIN.length + 1)) : email
}

const KEY_INGAT = 'shopkawaii:ingat'
export const ingatSaya = {
  get: () => localStorage.getItem(KEY_INGAT) !== '0',
  set: (v: boolean) => localStorage.setItem(KEY_INGAT, v ? '1' : '0'),
}

/** Sesi login: "Ingat saya" → tetap login (localStorage); jika tidak → hilang saat app ditutup. */
const authStorage = {
  getItem: (k: string) => localStorage.getItem(k) ?? sessionStorage.getItem(k),
  setItem: (k: string, v: string) => {
    if (ingatSaya.get()) {
      localStorage.setItem(k, v)
      sessionStorage.removeItem(k)
    } else {
      sessionStorage.setItem(k, v)
      localStorage.removeItem(k)
    }
  },
  removeItem: (k: string) => {
    localStorage.removeItem(k)
    sessionStorage.removeItem(k)
  },
}

export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { storage: authStorage, persistSession: true, autoRefreshToken: true } }) : null
export const MODE: 'supabase' | 'local' = supabase ? 'supabase' : 'local'

type Row = Record<string, any>
export interface ListOpts {
  eq?: Record<string, any>
  order?: string
  asc?: boolean
}

export interface Db {
  list<T>(table: string, opts?: ListOpts): Promise<T[]>
  get<T>(table: string, id: string | number): Promise<T | null>
  insert<T>(table: string, row: Row): Promise<T>
  update<T>(table: string, id: string | number, patch: Row): Promise<T>
  remove(table: string, id: string | number): Promise<void>
  uploadFoto(blob: Blob): Promise<string>
  subscribe(tables: string[], cb: () => void): () => void
}

// ---------------- Supabase ----------------
function supabaseDb(sb: SupabaseClient): Db {
  const check = <T>(r: { data: T; error: any }): T => {
    if (r.error) throw new Error(r.error.message)
    return r.data
  }
  return {
    async list(table, opts = {}) {
      let q = sb.from(table).select('*')
      for (const [k, v] of Object.entries(opts.eq || {})) q = q.eq(k, v)
      if (opts.order) q = q.order(opts.order, { ascending: opts.asc ?? true })
      return check(await q) as any
    },
    async get(table, id) {
      return check(await sb.from(table).select('*').eq('id', id).maybeSingle()) as any
    },
    async insert(table, row) {
      return check(await sb.from(table).insert(row).select().single()) as any
    },
    async update(table, id, patch) {
      return check(await sb.from(table).update(patch).eq('id', id).select().single()) as any
    },
    async remove(table, id) {
      check(await sb.from(table).delete().eq('id', id))
    },
    async uploadFoto(blob) {
      const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.jpg`
      check(await sb.storage.from('produk').upload(path, blob, { contentType: 'image/jpeg' }))
      return sb.storage.from('produk').getPublicUrl(path).data.publicUrl
    },
    subscribe(tables, cb) {
      const ch = sb.channel('rt-' + tables.join('-') + '-' + Math.random().toString(36).slice(2))
      for (const t of tables) ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => cb())
      ch.subscribe()
      return () => {
        sb.removeChannel(ch)
      }
    },
  }
}

// ---------------- Lokal (tanpa server, untuk coba-coba) ----------------
const LS = 'shopkawaii:'
const bus = new EventTarget()
let bc: BroadcastChannel | null = null
try {
  bc = new BroadcastChannel('shopkawaii')
  bc.onmessage = (e) => bus.dispatchEvent(new CustomEvent('change', { detail: e.data }))
} catch {
  /* tidak didukung */
}

function read(table: string): Row[] {
  try {
    return JSON.parse(localStorage.getItem(LS + table) || '[]')
  } catch {
    return []
  }
}
function write(table: string, rows: Row[]) {
  localStorage.setItem(LS + table, JSON.stringify(rows))
  bus.dispatchEvent(new CustomEvent('change', { detail: table }))
  bc?.postMessage(table)
}

const DEFAULTS: Record<string, Row> = {
  products: { asal: 'TH', mata_uang: 'THB', harga_beli: 0, kurs: 1, berat_gram: 0, ongkos_cargo: 0, modal: 0, harga_jual: 0, stok: 0, foto_url: null, catatan: null, category_id: null },
  live_sessions: { status: 'aktif', jastip_persen: 0, jastip_per_item: 0, selesai_at: null },
  live_orders: { product_id: null, harga: 0, modal: 0, qty: 1 },
  live_tagihan: { sudah_checkout: false, sudah_transfer: false },
  capital_entries: { kategori: 'lainnya', keterangan: null, nominal: 0 },
  categories: { urutan: 0 },
}

function seedLocal() {
  if (!localStorage.getItem(LS + 'settings')) {
    write('settings', [
      {
        id: 1, kurs_cny: 2250, kurs_thb: 470, kurs_updated_at: null, admin_shopee_pct: 10, checkout_shopee: 10000,
        jastip_persen: 0, jastip_per_item: 0, markup_default_pct: 40, cargo_cn_per_kg: 45000,
        maskapai_aktif: 'transnusa', bagasi_kg_aktif: 20, maskapai: MASKAPAI_DEFAULT, rekening: '',
      },
    ])
  }
  if (!localStorage.getItem(LS + 'categories')) {
    write('categories', ['Baju', 'Celana', 'Tas', 'Aksesoris', 'Skincare', 'Snack'].map((nama, i) => ({
      id: crypto.randomUUID(), nama, urutan: i + 1, created_at: new Date().toISOString(),
    })))
  }
}

function localDb(): Db {
  seedLocal()
  const adjustStok = (productId: string | null, delta: number) => {
    if (!productId || !delta) return
    const rows = read('products')
    const p = rows.find((r) => r.id === productId)
    if (p) {
      p.stok = (p.stok || 0) + delta
      write('products', rows)
    }
  }
  const unique: Record<string, string> = { customers: 'username', categories: 'nama' }
  return {
    async list(table, opts = {}) {
      let rows = read(table)
      for (const [k, v] of Object.entries(opts.eq || {})) rows = rows.filter((r) => r[k] === v)
      if (opts.order) {
        const k = opts.order
        const dir = opts.asc ?? true ? 1 : -1
        rows = [...rows].sort((a, b) => (a[k] > b[k] ? dir : a[k] < b[k] ? -dir : 0))
      }
      return rows as any
    },
    async get(table, id) {
      return (read(table).find((r) => r.id === id) as any) ?? null
    },
    async insert(table, row) {
      const rows = read(table)
      const u = unique[table]
      if (u && rows.some((r) => String(r[u]).toLowerCase() === String(row[u]).toLowerCase()))
        throw new Error(`"${row[u]}" sudah ada`)
      const r: Row = { ...(DEFAULTS[table] || {}), id: crypto.randomUUID(), created_at: new Date().toISOString(), ...row }
      rows.push(r)
      write(table, rows)
      if (table === 'live_orders') adjustStok(r.product_id, -r.qty)
      return r as any
    },
    async update(table, id, patch) {
      const rows = read(table)
      const i = rows.findIndex((r) => r.id === id)
      if (i < 0) throw new Error('Data tidak ditemukan')
      const old = rows[i]
      rows[i] = { ...old, ...patch }
      write(table, rows)
      if (table === 'live_orders') {
        adjustStok(old.product_id, old.qty)
        adjustStok(rows[i].product_id, -rows[i].qty)
      }
      return rows[i] as any
    },
    async remove(table, id) {
      const rows = read(table)
      const old = rows.find((r) => r.id === id)
      write(table, rows.filter((r) => r.id !== id))
      // hapus berantai sederhana
      if (table === 'live_sessions') {
        for (const t of ['live_orders', 'live_tagihan']) {
          const child = read(t)
          if (t === 'live_orders') child.filter((o) => o.session_id === id).forEach((o) => adjustStok(o.product_id, o.qty))
          write(t, child.filter((o) => o.session_id !== id))
        }
      }
      if (table === 'live_orders' && old) adjustStok(old.product_id, old.qty)
    },
    async uploadFoto(blob) {
      return await new Promise<string>((res, rej) => {
        const fr = new FileReader()
        fr.onload = () => res(fr.result as string)
        fr.onerror = rej
        fr.readAsDataURL(blob)
      })
    },
    subscribe(tables, cb) {
      const h = (e: Event) => {
        if (tables.includes((e as CustomEvent).detail)) cb()
      }
      bus.addEventListener('change', h)
      return () => bus.removeEventListener('change', h)
    },
  }
}

export const db: Db = supabase ? supabaseDb(supabase) : localDb()

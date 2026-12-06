export type MataUang = 'IDR' | 'CNY' | 'THB'
export type Asal = 'TH' | 'CN' | 'ID'

export interface PaketBagasi {
  kg: number
  harga: number
}

export interface Maskapai {
  id: string
  nama: string
  gratis_kg: number
  paket: PaketBagasi[]
  per_kg: number
  catatan: string
}

export interface Settings {
  id: number
  kurs_cny: number
  kurs_thb: number
  kurs_updated_at: string | null
  admin_shopee_pct: number
  checkout_shopee: number
  jastip_persen: number
  jastip_per_item: number
  markup_default_pct: number
  cargo_cn_per_kg: number
  maskapai_aktif: string
  bagasi_kg_aktif: number
  maskapai: Maskapai[]
  rekening: string
}

export interface Category {
  id: string
  nama: string
  urutan: number
}

export interface Product {
  id: string
  nama: string
  category_id: string | null
  asal: Asal
  mata_uang: MataUang
  harga_beli: number
  kurs: number
  berat_gram: number
  ongkos_cargo: number
  modal: number
  harga_jual: number
  stok: number
  foto_url: string | null
  catatan: string | null
  created_at: string
}

export interface Customer {
  id: string
  username: string
  created_at: string
}

export interface LiveSession {
  id: string
  judul: string
  status: 'aktif' | 'selesai'
  jastip_persen: number
  jastip_per_item: number
  created_at: string
  selesai_at: string | null
}

export interface LiveOrder {
  id: string
  session_id: string
  customer_id: string
  product_id: string | null
  nama_barang: string
  harga: number
  modal: number
  qty: number
  created_at: string
}

export interface LiveTagihan {
  id: string
  session_id: string
  customer_id: string
  sudah_checkout: boolean
  sudah_transfer: boolean
}

export interface CapitalEntry {
  id: string
  tanggal: string
  tipe: 'masuk' | 'keluar'
  kategori: string
  keterangan: string | null
  nominal: number
  created_at: string
}

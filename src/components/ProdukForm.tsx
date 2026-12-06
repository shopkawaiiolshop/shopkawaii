import { useRef, useState } from 'react'
import { db } from '../lib/db'
import { kursDari, laba, saranHargaJual } from '../lib/calc'
import { rp, simbol, uang } from '../lib/format'
import { kompresFoto } from '../lib/image'
import { useList } from '../lib/hooks'
import { useSettings } from '../lib/settings'
import type { Asal, Category, MataUang, Product } from '../lib/types'
import { Baris, Btn, Field, KotakUntung, NumInput, Segmen, TextInput, inputCls } from './ui'

export type DraftProduk = Partial<Product>

const MU_ASAL: Record<Asal, MataUang> = { TH: 'THB', CN: 'CNY', ID: 'IDR' }

export default function ProdukForm({ awal, onSelesai }: { awal?: DraftProduk; onSelesai: (p?: Product) => void }) {
  const { s, tarifTH } = useSettings()
  const { data: kategori } = useList<Category>('categories', { order: 'urutan' })
  const [p, setP] = useState<DraftProduk>(() => ({
    asal: 'TH',
    mata_uang: 'THB',
    harga_beli: 0,
    berat_gram: 0,
    stok: 1,
    harga_jual: 0,
    ...awal,
  }))
  const [cargoAuto, setCargoAuto] = useState(awal?.ongkos_cargo == null)
  const [foto, setFoto] = useState<Blob | null>(null)
  const [preview, setPreview] = useState<string | null>(awal?.foto_url ?? null)
  const [katBaru, setKatBaru] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const set = (patch: DraftProduk) => setP((x) => ({ ...x, ...patch }))
  const mu = (p.mata_uang || 'IDR') as MataUang
  const kurs = awal?.id && awal.kurs && awal.mata_uang === mu ? awal.kurs : kursDari(s, mu)
  const konversi = (p.harga_beli || 0) * kurs
  const tarifKg = p.asal === 'TH' ? tarifTH : p.asal === 'CN' ? s.cargo_cn_per_kg : 0
  const cargoHitung = Math.round(((p.berat_gram || 0) / 1000) * tarifKg)
  const cargo = cargoAuto ? cargoHitung : p.ongkos_cargo || 0
  const modal = Math.round(konversi + cargo)
  const saran = saranHargaJual(modal, s.markup_default_pct)
  const l = laba(modal, p.harga_jual || 0)

  async function pilihFoto(f?: File) {
    if (!f) return
    try {
      const b = await kompresFoto(f)
      setFoto(b)
      setPreview(URL.createObjectURL(b))
    } catch (e: any) {
      setErr(e.message)
    }
  }

  async function simpan() {
    if (!p.nama?.trim()) return setErr('Nama barang wajib diisi')
    setSaving(true)
    setErr('')
    try {
      let category_id = p.category_id ?? null
      if (katBaru.trim()) {
        const k = await db.insert<Category>('categories', { nama: katBaru.trim(), urutan: kategori.length + 1 })
        category_id = k.id
      }
      let foto_url = p.foto_url ?? null
      if (foto) foto_url = await db.uploadFoto(foto)
      const row = {
        nama: p.nama.trim(),
        category_id,
        asal: p.asal,
        mata_uang: mu,
        harga_beli: p.harga_beli || 0,
        kurs,
        berat_gram: p.berat_gram || 0,
        ongkos_cargo: cargo,
        modal,
        harga_jual: p.harga_jual || 0,
        stok: p.stok ?? 0,
        foto_url,
        catatan: p.catatan || null,
      }
      const hasil = awal?.id ? await db.update<Product>('products', awal.id, row) : await db.insert<Product>('products', row)
      onSelesai(hasil)
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex gap-3 mb-3">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-24 h-24 shrink-0 rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50 overflow-hidden flex items-center justify-center text-xs text-brand-600"
        >
          {preview ? <img src={preview} className="w-full h-full object-cover" alt="" /> : '📷 Foto'}
        </button>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pilihFoto(e.target.files?.[0])} />
        <div className="flex-1">
          <Field label="Nama barang">
            <TextInput value={p.nama || ''} onChange={(e) => set({ nama: e.target.value })} placeholder="Contoh: Kaos Hello Kitty" />
          </Field>
        </div>
      </div>

      <Field label="Etalase / kategori">
        {katBaru !== '' ? (
          <div className="flex gap-2">
            <TextInput autoFocus value={katBaru} onChange={(e) => setKatBaru(e.target.value)} placeholder="Nama kategori baru" />
            <Btn variant="ghost" type="button" onClick={() => setKatBaru('')}>Batal</Btn>
          </div>
        ) : (
          <select
            className={inputCls}
            value={p.category_id || ''}
            onChange={(e) => (e.target.value === '__baru' ? setKatBaru(' ') : set({ category_id: e.target.value || null }))}
          >
            <option value="">— Tanpa kategori —</option>
            {kategori.map((k) => (
              <option key={k.id} value={k.id}>{k.nama}</option>
            ))}
            <option value="__baru">+ Kategori baru…</option>
          </select>
        )}
      </Field>

      <Field label="Asal barang">
        <Segmen
          value={(p.asal || 'TH') as Asal}
          onChange={(a) => set({ asal: a, mata_uang: MU_ASAL[a] })}
          opsi={[
            { v: 'TH', label: '🇹🇭 Thailand' },
            { v: 'CN', label: '🇨🇳 China' },
            { v: 'ID', label: '🇮🇩 Lokal' },
          ]}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Harga beli">
          <div className="flex gap-1">
            <select className={`${inputCls} !w-20 !px-2`} value={mu} onChange={(e) => set({ mata_uang: e.target.value as MataUang })}>
              <option value="THB">฿</option>
              <option value="CNY">¥</option>
              <option value="IDR">Rp</option>
            </select>
            <NumInput value={p.harga_beli || 0} onChange={(v) => set({ harga_beli: v })} />
          </div>
        </Field>
        <Field label="Berat per pcs">
          <NumInput value={p.berat_gram || 0} onChange={(v) => set({ berat_gram: v })} suffix="gram" />
        </Field>
      </div>

      <Field
        label="Ongkos cargo per pcs"
        hint={
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={cargoAuto} onChange={(e) => setCargoAuto(e.target.checked)} />
            Hitung otomatis ({rp(tarifKg)}/kg × berat)
          </label>
        }
      >
        {cargoAuto ? (
          <div className={`${inputCls} bg-gray-50 text-gray-500`}>{rp(cargoHitung)}</div>
        ) : (
          <NumInput value={p.ongkos_cargo || 0} onChange={(v) => set({ ongkos_cargo: v })} prefix="Rp" />
        )}
      </Field>

      <div className="rounded-2xl bg-gray-50 p-3 mb-3 text-sm">
        <Baris label={`Harga asli`} nilai={uang(p.harga_beli || 0, mu)} kecil={mu !== 'IDR' ? `kurs 1${simbol[mu]} = ${rp(kurs)}` : undefined} />
        <Baris label="Harga konversi" nilai={rp(konversi)} />
        <Baris label="+ Cargo" nilai={rp(cargo)} />
        <Baris label="Modal per pcs" nilai={rp(modal)} tebal warna="brand" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Harga jual" hint={modal > 0 && <button type="button" className="text-brand-600 underline" onClick={() => set({ harga_jual: saran })}>Pakai saran {rp(saran)} (+{s.markup_default_pct}%)</button>}>
          <NumInput value={p.harga_jual || 0} onChange={(v) => set({ harga_jual: v })} prefix="Rp" />
        </Field>
        <Field label="Stok">
          <div className="flex items-center gap-1">
            <Btn type="button" variant="ghost" className="!px-3" onClick={() => set({ stok: Math.max(0, (p.stok || 0) - 1) })}>−</Btn>
            <NumInput value={p.stok || 0} onChange={(v) => set({ stok: Math.round(v) })} className="text-center" />
            <Btn type="button" variant="ghost" className="!px-3" onClick={() => set({ stok: (p.stok || 0) + 1 })}>+</Btn>
          </div>
        </Field>
      </div>

      {(p.harga_jual || 0) > 0 && <KotakUntung {...l} />}

      <Field label="Catatan (opsional)">
        <TextInput value={p.catatan || ''} onChange={(e) => set({ catatan: e.target.value })} placeholder="Ukuran, warna, link toko…" />
      </Field>

      {err && <p className="text-sm text-red-600 mb-3">{err}</p>}
      <div className="flex gap-2">
        <Btn type="button" variant="ghost" className="flex-1" onClick={() => onSelesai()}>Batal</Btn>
        <Btn type="button" className="flex-[2]" disabled={saving} onClick={simpan}>
          {saving ? 'Menyimpan…' : awal?.id ? 'Simpan perubahan' : 'Simpan barang'}
        </Btn>
      </div>
    </div>
  )
}

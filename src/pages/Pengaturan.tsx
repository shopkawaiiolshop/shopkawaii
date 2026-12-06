import { useEffect, useState } from 'react'
import { db, keUsername, MODE, supabase } from '../lib/db'
import { rp } from '../lib/format'
import { useList } from '../lib/hooks'
import { hitungBagasi, MASKAPAI_DEFAULT } from '../lib/maskapai'
import { useSettings } from '../lib/settings'
import type { Category, Maskapai, Settings } from '../lib/types'
import { Btn, Card, Field, Judul, NumInput, TextInput, inputCls } from '../components/ui'

export default function Pengaturan() {
  const { s, simpan, perbaruiKurs } = useSettings()
  const [d, setD] = useState<Settings>(s)
  const [msg, setMsg] = useState('')
  const [loadingKurs, setLoadingKurs] = useState(false)
  useEffect(() => setD(s), [s])
  const set = (p: Partial<Settings>) => setD((x) => ({ ...x, ...p }))
  const setM = (i: number, p: Partial<Maskapai>) => set({ maskapai: d.maskapai.map((m, j) => (j === i ? { ...m, ...p } : m)) })
  const berubah = JSON.stringify(d) !== JSON.stringify(s)

  async function save() {
    const { id: _id, ...rest } = d
    await simpan(rest)
    setMsg('✓ Tersimpan')
    setTimeout(() => setMsg(''), 2000)
  }

  const aktif = d.maskapai.find((m) => m.id === d.maskapai_aktif)
  const hasilAktif = aktif ? hitungBagasi(aktif, d.bagasi_kg_aktif) : null

  return (
    <div className="space-y-4 pb-16">
      <Card>
        <Judul
          kanan={
            <Btn
              variant="soft"
              className="!py-1.5 text-sm"
              disabled={loadingKurs}
              onClick={async () => {
                setLoadingKurs(true)
                try {
                  await perbaruiKurs()
                  setMsg('✓ Kurs diperbarui')
                } catch {
                  setMsg('Gagal ambil kurs, isi manual')
                }
                setLoadingKurs(false)
                setTimeout(() => setMsg(''), 2500)
              }}
            >
              {loadingKurs ? 'Mengambil…' : '↻ Kurs terbaru'}
            </Btn>
          }
        >
          💱 Kurs
        </Judul>
        <div className="grid grid-cols-2 gap-3">
          <Field label="1 Yuan (¥) =">
            <NumInput value={d.kurs_cny} onChange={(v) => set({ kurs_cny: v })} prefix="Rp" />
          </Field>
          <Field label="1 Baht (฿) =">
            <NumInput value={d.kurs_thb} onChange={(v) => set({ kurs_thb: v })} prefix="Rp" />
          </Field>
        </div>
        <p className="text-xs text-gray-400">Otomatis diperbarui sekali sehari. Bisa diubah manual (mis. pakai kurs money changer).</p>
      </Card>

      <Card>
        <Judul>🛒 Shopee & jastip</Judul>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Potongan admin Shopee">
            <NumInput value={d.admin_shopee_pct} onChange={(v) => set({ admin_shopee_pct: v })} suffix="%" />
          </Field>
          <Field label="Checkout Shopee saat live">
            <NumInput value={d.checkout_shopee} onChange={(v) => set({ checkout_shopee: v })} prefix="Rp" />
          </Field>
          <Field label="Fee jastip default %">
            <NumInput value={d.jastip_persen} onChange={(v) => set({ jastip_persen: v })} suffix="%" />
          </Field>
          <Field label="Fee jastip default /item">
            <NumInput value={d.jastip_per_item} onChange={(v) => set({ jastip_per_item: v })} prefix="Rp" />
          </Field>
          <Field label="Markup saran harga jual">
            <NumInput value={d.markup_default_pct} onChange={(v) => set({ markup_default_pct: v })} suffix="%" />
          </Field>
          <Field label="Cargo China→ID">
            <NumInput value={d.cargo_cn_per_kg} onChange={(v) => set({ cargo_cn_per_kg: v })} prefix="Rp" suffix="/kg" />
          </Field>
        </div>
        <Field label="Rekening transfer (muncul di rekap pembeli)">
          <TextInput value={d.rekening} onChange={(e) => set({ rekening: e.target.value })} placeholder="BCA 1234567890 a.n. Nama" />
        </Field>
      </Card>

      <Card>
        <Judul>✈️ Cargo pesawat Thailand → Indonesia</Judul>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Maskapai yang biasa dipakai">
            <select className={inputCls} value={d.maskapai_aktif} onChange={(e) => set({ maskapai_aktif: e.target.value })}>
              {d.maskapai.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}
            </select>
          </Field>
          <Field label="Total barang per trip">
            <NumInput value={d.bagasi_kg_aktif} onChange={(v) => set({ bagasi_kg_aktif: v })} suffix="kg" />
          </Field>
        </div>
        {hasilAktif && (
          <div className="rounded-xl bg-sky-50 text-sky-900 text-sm p-3 mb-3">
            Tarif cargo default: <b>{rp(hasilAktif.perKg)}/kg</b> ({rp(hasilAktif.biaya)} · {hasilAktif.rincian})
          </div>
        )}
        <p className="text-xs text-amber-600 mb-3">
          ⚠️ Tarif di bawah ini perkiraan awal rute Bangkok–Jakarta. Cek harga terbaru di app/website maskapai lalu ubah di sini.
        </p>

        <div className="space-y-3">
          {d.maskapai.map((m, i) => (
            <details key={m.id} className="rounded-xl border border-gray-100 p-3">
              <summary className="font-medium cursor-pointer">
                {m.nama} <span className="text-xs text-gray-400">· {m.paket.length} paket · {rp(m.per_kg)}/kg</span>
              </summary>
              <div className="mt-3">
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Nama">
                    <TextInput value={m.nama} onChange={(e) => setM(i, { nama: e.target.value })} />
                  </Field>
                  <Field label="Bagasi gratis">
                    <NumInput value={m.gratis_kg} onChange={(v) => setM(i, { gratis_kg: v })} suffix="kg" />
                  </Field>
                </div>
                <Field label="Tarif kelebihan / per kg">
                  <NumInput value={m.per_kg} onChange={(v) => setM(i, { per_kg: v })} prefix="Rp" suffix="/kg" />
                </Field>
                <div className="text-xs font-medium text-gray-500 mb-1">Paket bagasi prepaid</div>
                {m.paket.map((p, j) => (
                  <div key={j} className="flex gap-2 mb-2 items-center">
                    <NumInput value={p.kg} onChange={(v) => setM(i, { paket: m.paket.map((x, k) => (k === j ? { ...x, kg: v } : x)) })} suffix="kg" className="w-28" />
                    <NumInput value={p.harga} onChange={(v) => setM(i, { paket: m.paket.map((x, k) => (k === j ? { ...x, harga: v } : x)) })} prefix="Rp" className="flex-1" />
                    <button className="text-red-400 px-2" onClick={() => setM(i, { paket: m.paket.filter((_, k) => k !== j) })}>✕</button>
                  </div>
                ))}
                <Btn variant="ghost" className="!py-1.5 text-sm" onClick={() => setM(i, { paket: [...m.paket, { kg: 0, harga: 0 }] })}>+ Paket</Btn>
                <Field label="Catatan">
                  <TextInput value={m.catatan} onChange={(e) => setM(i, { catatan: e.target.value })} />
                </Field>
                <Btn variant="danger" className="!py-1.5 text-sm" onClick={() => set({ maskapai: d.maskapai.filter((_, k) => k !== i) })}>Hapus maskapai</Btn>
              </div>
            </details>
          ))}
        </div>
        <div className="flex gap-2 mt-3">
          <Btn
            variant="soft"
            className="flex-1 text-sm"
            onClick={() => set({ maskapai: [...d.maskapai, { id: crypto.randomUUID().slice(0, 8), nama: 'Maskapai baru', gratis_kg: 0, paket: [], per_kg: 0, catatan: '' }] })}
          >
            + Tambah maskapai
          </Btn>
          <Btn variant="ghost" className="text-sm" onClick={() => set({ maskapai: MASKAPAI_DEFAULT })}>Reset</Btn>
        </div>
      </Card>

      <KelolaKategori />

      <Card>
        <Judul>Akun</Judul>
        <p className="text-sm text-gray-500 mb-3">
          {MODE === 'local'
            ? 'Mode Lokal: data hanya di perangkat ini. Isi VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY agar data tersinkron untuk owner & karyawan.'
            : 'Terhubung ke Supabase. Data tersinkron antar perangkat.'}
        </p>
        {supabase && <AkunAktif />}
      </Card>

      {(berubah || msg) && (
        <div className="fixed bottom-20 inset-x-0 z-40 px-4 pb-safe">
          <div className="mx-auto max-w-lg">
            {msg ? (
              <div className="bg-gray-900 text-white text-center rounded-xl py-3">{msg}</div>
            ) : (
              <Btn className="w-full !py-3.5 shadow-lg" onClick={save}>Simpan pengaturan</Btn>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function AkunAktif() {
  const [nama, setNama] = useState('')
  useEffect(() => {
    supabase!.auth.getUser().then(({ data }) => setNama(keUsername(data.user?.email)))
  }, [])
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm">
        Masuk sebagai <b>{nama || '…'}</b>
      </span>
      <Btn variant="ghost" onClick={() => supabase!.auth.signOut()}>Keluar</Btn>
    </div>
  )
}

function KelolaKategori() {
  const { data: kategori } = useList<Category>('categories', { order: 'urutan' })
  const [baru, setBaru] = useState('')
  const [err, setErr] = useState('')
  return (
    <Card>
      <Judul>🏷️ Etalase / kategori</Judul>
      <div className="space-y-2 mb-3">
        {kategori.map((k) => (
          <div key={k.id} className="flex gap-2">
            <TextInput
              defaultValue={k.nama}
              onBlur={(e) => e.target.value.trim() && e.target.value !== k.nama && db.update('categories', k.id, { nama: e.target.value.trim() })}
            />
            <button className="text-red-400 px-2" onClick={() => db.remove('categories', k.id)} aria-label="Hapus">✕</button>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <TextInput placeholder="Kategori baru" value={baru} onChange={(e) => setBaru(e.target.value)} />
        <Btn
          onClick={async () => {
            if (!baru.trim()) return
            try {
              await db.insert('categories', { nama: baru.trim(), urutan: kategori.length + 1 })
              setBaru('')
              setErr('')
            } catch (e: any) {
              setErr(e.message)
            }
          }}
        >
          Tambah
        </Btn>
      </div>
      {err && <p className="text-sm text-red-600 mt-2">{err}</p>}
    </Card>
  )
}

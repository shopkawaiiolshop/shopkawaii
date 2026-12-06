import { useMemo, useState } from 'react'
import { db } from '../lib/db'
import { laba } from '../lib/calc'
import { persen, rp, uang } from '../lib/format'
import { useList } from '../lib/hooks'
import type { Category, Product } from '../lib/types'
import ProdukForm, { type DraftProduk } from '../components/ProdukForm'
import { Btn, Chip, Kosong, Sheet, Stat, TextInput } from '../components/ui'

const BENDERA = { TH: '🇹🇭', CN: '🇨🇳', ID: '🇮🇩' }

export default function Stok() {
  const { data: produk, loading } = useList<Product>('products', { order: 'created_at', asc: false })
  const { data: kategori } = useList<Category>('categories', { order: 'urutan' })
  const [kat, setKat] = useState<string>('semua')
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState<DraftProduk | null>(null)
  const [hapus, setHapus] = useState<Product | null>(null)

  const tampil = useMemo(
    () =>
      produk.filter(
        (p) =>
          (kat === 'semua' || (kat === 'none' ? !p.category_id : p.category_id === kat)) &&
          (!q || p.nama.toLowerCase().includes(q.toLowerCase())),
      ),
    [produk, kat, q],
  )
  const nilaiStok = produk.reduce((a, p) => a + Math.max(0, p.stok) * p.modal, 0)
  const totalPcs = produk.reduce((a, p) => a + Math.max(0, p.stok), 0)
  const namaKat = (id: string | null) => kategori.find((k) => k.id === id)?.nama ?? 'Tanpa kategori'

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Total stok" nilai={`${totalPcs} pcs`} sub={`${produk.length} jenis barang`} />
        <Stat label="Nilai modal stok" nilai={rp(nilaiStok)} />
      </div>
      <TextInput placeholder="🔍 Cari barang…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
        <Chip aktif={kat === 'semua'} onClick={() => setKat('semua')}>Semua</Chip>
        {kategori.map((k) => (
          <Chip key={k.id} aktif={kat === k.id} onClick={() => setKat(k.id)}>{k.nama}</Chip>
        ))}
        <Chip aktif={kat === 'none'} onClick={() => setKat('none')}>Lainnya</Chip>
      </div>

      {loading ? (
        <Kosong>Memuat…</Kosong>
      ) : tampil.length === 0 ? (
        <Kosong>Belum ada barang. Tekan tombol + untuk menambah.</Kosong>
      ) : (
        <div className="space-y-2">
          {tampil.map((p) => {
            const l = laba(p.modal, p.harga_jual)
            return (
              <button key={p.id} onClick={() => setEdit(p)} className="w-full text-left bg-white rounded-2xl border border-brand-100 p-3 flex gap-3">
                <div className="w-20 h-20 rounded-xl bg-brand-50 overflow-hidden shrink-0 flex items-center justify-center text-2xl">
                  {p.foto_url ? <img src={p.foto_url} alt="" className="w-full h-full object-cover" loading="lazy" /> : '🛍️'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2">
                    <span className="font-medium truncate">{p.nama}</span>
                    <span className={`text-xs rounded-full px-2 py-0.5 shrink-0 h-fit ${p.stok <= 0 ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>
                      Stok {p.stok}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400">
                    {BENDERA[p.asal]} {namaKat(p.category_id)} · beli {uang(p.harga_beli, p.mata_uang)}
                  </div>
                  <div className="text-sm mt-1 flex flex-wrap gap-x-3">
                    <span>Modal <b>{rp(p.modal)}</b></span>
                    <span>Jual <b className="text-brand-600">{rp(p.harga_jual)}</b></span>
                  </div>
                  {p.harga_jual > 0 && (
                    <div className={`text-xs ${l.untung >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      Untung {rp(l.untung)} ({persen(l.pctModal)})
                    </div>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}

      <button
        onClick={() => setEdit({})}
        className="fixed right-4 bottom-24 z-20 w-14 h-14 rounded-full bg-brand-500 text-white text-3xl shadow-lg active:bg-brand-600"
        aria-label="Tambah barang"
      >
        +
      </button>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Ubah barang' : 'Barang baru'}>
        {edit && (
          <>
            <ProdukForm awal={edit} onSelesai={() => setEdit(null)} />
            {edit.id && (
              <Btn variant="danger" className="w-full mt-3" onClick={() => { setHapus(edit as Product); setEdit(null) }}>
                Hapus barang
              </Btn>
            )}
          </>
        )}
      </Sheet>
      <Sheet open={!!hapus} onClose={() => setHapus(null)} title="Hapus barang?">
        <p className="mb-4 text-gray-600">"{hapus?.nama}" akan dihapus. Pesanan live lama tetap tersimpan.</p>
        <div className="flex gap-2">
          <Btn variant="ghost" className="flex-1" onClick={() => setHapus(null)}>Batal</Btn>
          <Btn variant="danger" className="flex-1" onClick={async () => { await db.remove('products', hapus!.id); setHapus(null) }}>Hapus</Btn>
        </div>
      </Sheet>
    </div>
  )
}

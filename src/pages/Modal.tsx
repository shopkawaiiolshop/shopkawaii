import { useMemo, useState } from 'react'
import { db } from '../lib/db'
import { rp, tgl } from '../lib/format'
import { useList } from '../lib/hooks'
import type { CapitalEntry } from '../lib/types'
import { Btn, Card, Chip, Field, Kosong, NumInput, Segmen, Sheet, Stat, TextInput, inputCls } from '../components/ui'

const KATEGORI = {
  masuk: ['Modal awal', 'Tambahan modal', 'Hasil penjualan', 'Lainnya'],
  keluar: ['Belanja barang', 'Cargo / bagasi', 'Tiket pesawat', 'Ongkir lokal', 'Packing', 'Operasional', 'Lainnya'],
}

const hariIni = () => new Date().toISOString().slice(0, 10)

export default function Modal() {
  const { data } = useList<CapitalEntry>('capital_entries', { order: 'tanggal', asc: false })
  const [form, setForm] = useState<Partial<CapitalEntry> | null>(null)
  const [bulan, setBulan] = useState(hariIni().slice(0, 7))

  const filter = useMemo(() => data.filter((e) => !bulan || e.tanggal.startsWith(bulan)), [data, bulan])
  const sum = (arr: CapitalEntry[], t: 'masuk' | 'keluar') => arr.filter((e) => e.tipe === t).reduce((a, e) => a + Number(e.nominal), 0)
  const saldo = sum(data, 'masuk') - sum(data, 'keluar')
  const bulanList = [...new Set(data.map((e) => e.tanggal.slice(0, 7)).concat(hariIni().slice(0, 7)))].sort().reverse()

  async function simpan() {
    if (!form?.nominal) return
    const row = {
      tanggal: form.tanggal || hariIni(),
      tipe: form.tipe || 'keluar',
      kategori: form.kategori || 'Lainnya',
      keterangan: form.keterangan || null,
      nominal: form.nominal,
    }
    if (form.id) await db.update('capital_entries', form.id, row)
    else await db.insert('capital_entries', row)
    setForm(null)
  }

  return (
    <div className="space-y-3">
      <Card className="!bg-brand-500 !text-white !border-0">
        <div className="text-sm opacity-80">Saldo modal saat ini</div>
        <div className="text-3xl font-bold tabular-nums">{rp(saldo)}</div>
      </Card>
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {bulanList.map((b) => (
          <Chip key={b} aktif={bulan === b} onClick={() => setBulan(b)}>
            {new Date(b + '-01').toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}
          </Chip>
        ))}
        <Chip aktif={!bulan} onClick={() => setBulan('')}>Semua</Chip>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Masuk" nilai={<span className="text-emerald-600">{rp(sum(filter, 'masuk'))}</span>} />
        <Stat label="Keluar" nilai={<span className="text-red-600">{rp(sum(filter, 'keluar'))}</span>} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Btn variant="soft" onClick={() => setForm({ tipe: 'masuk', kategori: KATEGORI.masuk[0], tanggal: hariIni() })}>+ Uang masuk</Btn>
        <Btn variant="soft" onClick={() => setForm({ tipe: 'keluar', kategori: KATEGORI.keluar[0], tanggal: hariIni() })}>− Uang keluar</Btn>
      </div>

      {filter.length === 0 ? (
        <Kosong>Belum ada catatan di periode ini.</Kosong>
      ) : (
        <Card className="!p-0 divide-y">
          {filter.map((e) => (
            <button key={e.id} onClick={() => setForm(e)} className="w-full flex items-center gap-3 px-4 py-3 text-left">
              <div className="flex-1 min-w-0">
                <div className="font-medium">{e.kategori}</div>
                <div className="text-xs text-gray-400 truncate">{tgl(e.tanggal)}{e.keterangan ? ` · ${e.keterangan}` : ''}</div>
              </div>
              <span className={`tabular-nums font-semibold ${e.tipe === 'masuk' ? 'text-emerald-600' : 'text-red-600'}`}>
                {e.tipe === 'masuk' ? '+' : '−'}{rp(e.nominal)}
              </span>
            </button>
          ))}
        </Card>
      )}

      <Sheet open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Ubah catatan' : 'Catatan baru'}>
        {form && (
          <>
            <Field label="Jenis">
              <Segmen
                value={form.tipe || 'keluar'}
                onChange={(t) => setForm({ ...form, tipe: t, kategori: KATEGORI[t][0] })}
                opsi={[{ v: 'masuk', label: 'Uang masuk' }, { v: 'keluar', label: 'Uang keluar' }]}
              />
            </Field>
            <Field label="Nominal">
              <NumInput value={form.nominal || 0} onChange={(v) => setForm({ ...form, nominal: v })} prefix="Rp" autoFocus />
            </Field>
            <Field label="Kategori">
              <select className={inputCls} value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })}>
                {KATEGORI[form.tipe || 'keluar'].map((k) => <option key={k}>{k}</option>)}
              </select>
            </Field>
            <Field label="Tanggal">
              <TextInput type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} />
            </Field>
            <Field label="Keterangan (opsional)">
              <TextInput value={form.keterangan || ''} onChange={(e) => setForm({ ...form, keterangan: e.target.value })} placeholder="mis. belanja Pratunam" />
            </Field>
            <div className="flex gap-2">
              {form.id && <Btn variant="danger" onClick={async () => { await db.remove('capital_entries', form.id!); setForm(null) }}>Hapus</Btn>}
              <Btn className="flex-1" onClick={simpan} disabled={!form.nominal}>Simpan</Btn>
            </div>
          </>
        )}
      </Sheet>
    </div>
  )
}

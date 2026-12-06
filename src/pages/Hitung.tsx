import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { beratVolume, kursDari, laba, potonganAdmin, saranHargaJual, type ModeAdmin } from '../lib/calc'
import { angka, persen, rp, simbol, uang } from '../lib/format'
import { hitungBagasi } from '../lib/maskapai'
import { useSettings } from '../lib/settings'
import type { MataUang } from '../lib/types'
import ProdukForm, { type DraftProduk } from '../components/ProdukForm'
import { Baris, Btn, Card, Field, KotakUntung, NumInput, Segmen, Sheet, inputCls } from '../components/ui'

type Tab = 'th' | 'cn' | 'ongkir' | 'jastip'

export default function Hitung() {
  const [sp, setSp] = useSearchParams()
  const tab = (sp.get('t') as Tab) || 'th'
  const [draft, setDraft] = useState<DraftProduk | null>(null)
  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
        {(
          [
            ['th', '🇹🇭 Thailand'],
            ['cn', '🇨🇳 Taobao vs 1688'],
            ['ongkir', '✈️ Ongkir/Cargo'],
            ['jastip', '🛍️ Jastip'],
          ] as [Tab, string][]
        ).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setSp({ t: k }, { replace: true })}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium border ${
              tab === k ? 'bg-brand-500 text-white border-brand-500' : 'bg-white text-gray-600 border-gray-200'
            }`}
          >
            {l}
          </button>
        ))}
      </div>
      <KursInfo />
      {tab === 'th' && <KalkThailand onSimpan={setDraft} />}
      {tab === 'cn' && <KalkChina onSimpan={setDraft} />}
      {tab === 'ongkir' && <KalkOngkir />}
      {tab === 'jastip' && <KalkJastip />}
      <Sheet open={!!draft} onClose={() => setDraft(null)} title="Simpan ke stok">
        {draft && <ProdukForm awal={draft} onSelesai={() => setDraft(null)} />}
      </Sheet>
    </div>
  )
}

function KursInfo() {
  const { s } = useSettings()
  return (
    <div className="text-xs text-gray-500 flex gap-3">
      <span>¥1 = {rp(s.kurs_cny)}</span>
      <span>฿1 = {rp(s.kurs_thb)}</span>
      <span className="text-gray-400">(ubah di Pengaturan)</span>
    </div>
  )
}

function PilihAdmin({ v, set }: { v: ModeAdmin; set: (m: ModeAdmin) => void }) {
  const { s } = useSettings()
  return (
    <Field label={`Potongan admin Shopee (${angka(s.admin_shopee_pct)}%)`}>
      <Segmen
        value={v}
        onChange={set}
        opsi={[
          { v: 'live', label: `Live (${rp(s.checkout_shopee)})` },
          { v: 'penuh', label: 'Checkout penuh' },
          { v: 'tanpa', label: 'Tanpa' },
        ]}
      />
    </Field>
  )
}

function PilihMaskapai({
  id,
  setId,
  kg,
  setKg,
}: {
  id: string
  setId: (v: string) => void
  kg: number
  setKg: (v: number) => void
}) {
  const { s } = useSettings()
  const m = s.maskapai.find((x) => x.id === id) || s.maskapai[0]
  const h = m ? hitungBagasi(m, kg) : null
  return (
    <div className="rounded-2xl bg-sky-50 p-3 mb-3">
      <div className="grid grid-cols-2 gap-2">
        <Field label="Maskapai / cargo">
          <select className={inputCls} value={id} onChange={(e) => setId(e.target.value)}>
            {s.maskapai.map((x) => (
              <option key={x.id} value={x.id}>{x.nama}</option>
            ))}
          </select>
        </Field>
        <Field label="Total barang 1 trip">
          <NumInput value={kg} onChange={setKg} suffix="kg" />
        </Field>
      </div>
      {h && (
        <div className="text-sm text-sky-900">
          Biaya bagasi {rp(h.biaya)} · <b>{rp(h.perKg)}/kg</b>
          <span className="block text-xs text-sky-700">{h.rincian}</span>
        </div>
      )}
    </div>
  )
}

// ======================= THAILAND =======================
function KalkThailand({ onSimpan }: { onSimpan: (d: DraftProduk) => void }) {
  const { s } = useSettings()
  const [mu, setMu] = useState<MataUang>('THB')
  const [harga, setHarga] = useState(0)
  const [berat, setBerat] = useState(0)
  const [jual, setJual] = useState(0)
  const [mId, setMId] = useState(s.maskapai_aktif)
  const [kgTrip, setKgTrip] = useState(s.bagasi_kg_aktif)
  const [mode, setMode] = useState<ModeAdmin>('live')

  const kurs = kursDari(s, mu)
  const m = s.maskapai.find((x) => x.id === mId) || s.maskapai[0]
  const perKg = m ? hitungBagasi(m, kgTrip).perKg : 0
  const konversi = harga * kurs
  const cargo = Math.round((berat / 1000) * perKg)
  const modal = Math.round(konversi + cargo)
  const saran = saranHargaJual(modal, s.markup_default_pct)
  const admin = potonganAdmin(s, jual, mode)
  const l = laba(modal, jual, admin)

  return (
    <Card>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Harga barang">
          <div className="flex gap-1">
            <select className={`${inputCls} !w-16 !px-2`} value={mu} onChange={(e) => setMu(e.target.value as MataUang)}>
              <option value="THB">฿</option>
              <option value="CNY">¥</option>
              <option value="IDR">Rp</option>
            </select>
            <NumInput value={harga} onChange={setHarga} autoFocus />
          </div>
        </Field>
        <Field label="Berat per pcs">
          <NumInput value={berat} onChange={setBerat} suffix="gram" />
        </Field>
      </div>

      <PilihMaskapai id={mId} setId={setMId} kg={kgTrip} setKg={setKgTrip} />

      <div className="rounded-2xl bg-gray-50 p-3 mb-3">
        <Baris label="Harga asli" nilai={uang(harga, mu)} />
        <Baris label="Harga konversi" nilai={rp(konversi)} kecil={mu !== 'IDR' ? `1${simbol[mu]} = ${rp(kurs)}` : undefined} />
        <Baris label="+ Cargo pesawat" nilai={rp(cargo)} kecil={`${angka(berat / 1000)}kg × ${rp(perKg)}/kg`} />
        <Baris label="Modal (konversi + cargo)" nilai={rp(modal)} tebal warna="brand" />
      </div>

      <Field
        label="Harga jual"
        hint={modal > 0 && <button className="text-brand-600 underline" onClick={() => setJual(saran)}>Pakai saran {rp(saran)} (markup {s.markup_default_pct}%)</button>}
      >
        <NumInput value={jual} onChange={setJual} prefix="Rp" />
      </Field>
      <PilihAdmin v={mode} set={setMode} />

      {jual > 0 && (
        <>
          <div className="rounded-2xl bg-gray-50 p-3">
            <Baris label="Harga jual" nilai={rp(jual)} />
            <Baris label="− Modal" nilai={rp(modal)} />
            <Baris label="− Admin Shopee" nilai={rp(admin)} />
          </div>
          <KotakUntung {...l} />
        </>
      )}

      <Btn
        className="w-full mt-4"
        variant="soft"
        disabled={!harga}
        onClick={() =>
          onSimpan({ asal: mu === 'CNY' ? 'CN' : mu === 'IDR' ? 'ID' : 'TH', mata_uang: mu, harga_beli: harga, berat_gram: berat, ongkos_cargo: cargo, harga_jual: jual })
        }
      >
        + Simpan ke stok
      </Btn>
    </Card>
  )
}

// ======================= CHINA: TAOBAO vs 1688 =======================
interface Sumber {
  harga: number
  ongkirLokal: number
  qty: number
}

function KalkChina({ onSimpan }: { onSimpan: (d: DraftProduk) => void }) {
  const { s } = useSettings()
  const [tb, setTb] = useState<Sumber>({ harga: 0, ongkirLokal: 0, qty: 1 })
  const [al, setAl] = useState<Sumber>({ harga: 0, ongkirLokal: 0, qty: 2 })
  const [berat, setBerat] = useState(0)
  const [cargoKg, setCargoKg] = useState(s.cargo_cn_per_kg)
  const [jual, setJual] = useState(0)
  const [mode, setMode] = useState<ModeAdmin>('live')

  const hitung = (x: Sumber) => {
    const qty = Math.max(1, x.qty)
    const barangIdr = (x.harga * qty + x.ongkirLokal) * s.kurs_cny
    const cargo = (berat / 1000) * cargoKg * qty
    const total = barangIdr + cargo
    const perPcs = Math.round(total / qty)
    return { qty, barangIdr, cargo, total, perPcs, ada: x.harga > 0 }
  }
  const a = hitung(tb)
  const b = hitung(al)
  const keduanya = a.ada && b.ada
  const menang = keduanya ? (a.perPcs <= b.perPcs ? 'taobao' : '1688') : a.ada ? 'taobao' : b.ada ? '1688' : null
  const selisih = Math.abs(a.perPcs - b.perPcs)
  const best = menang === '1688' ? b : a
  const saran = saranHargaJual(best.perPcs, s.markup_default_pct)
  const admin = potonganAdmin(s, jual, mode)

  return (
    <Card>
      <div className="grid grid-cols-2 gap-3 mb-1">
        <Field label="Berat per pcs">
          <NumInput value={berat} onChange={setBerat} suffix="gram" />
        </Field>
        <Field label="Cargo China→ID">
          <NumInput value={cargoKg} onChange={setCargoKg} prefix="Rp" suffix="/kg" />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Kolom nama="Taobao" v={tb} set={setTb} h={a} emas={keduanya && menang === 'taobao'} jual={jual} admin={admin} />
        <Kolom nama="1688" v={al} set={setAl} h={b} emas={keduanya && menang === '1688'} jual={jual} admin={admin} />
      </div>
      {keduanya && (
        <div className="mt-3 rounded-2xl bg-emerald-100 text-emerald-900 p-3 text-sm">
          <b>{menang === 'taobao' ? 'Taobao' : '1688'}</b> lebih murah {rp(selisih)}/pcs
          {selisih > 0 && <> · hemat {rp(selisih * best.qty)} untuk {best.qty} pcs</>}
        </div>
      )}
      <div className="mt-3">
        <Field
          label="Harga jual /pcs"
          hint={best.perPcs > 0 && <button className="text-brand-600 underline" onClick={() => setJual(saran)}>Pakai saran {rp(saran)}</button>}
        >
          <NumInput value={jual} onChange={setJual} prefix="Rp" />
        </Field>
        <PilihAdmin v={mode} set={setMode} />
        {jual > 0 && best.perPcs > 0 && <KotakUntung {...laba(best.perPcs, jual, admin)} />}
      </div>
      <Btn
        className="w-full mt-4"
        variant="soft"
        disabled={!menang}
        onClick={() => {
          const src = menang === '1688' ? al : tb
          onSimpan({
            asal: 'CN',
            mata_uang: 'CNY',
            harga_beli: Math.round(((src.harga * best.qty + src.ongkirLokal) / best.qty) * 100) / 100,
            berat_gram: berat,
            ongkos_cargo: Math.round(best.cargo / best.qty),
            harga_jual: jual,
            stok: best.qty,
            catatan: `Beli di ${menang === '1688' ? '1688' : 'Taobao'}`,
          })
        }}
      >
        + Simpan pilihan termurah ke stok
      </Btn>
    </Card>
  )
}

interface HasilSumber {
  qty: number
  barangIdr: number
  cargo: number
  total: number
  perPcs: number
  ada: boolean
}

function Kolom({
  nama,
  v,
  set,
  h,
  emas,
  jual,
  admin,
}: {
  nama: string
  v: Sumber
  set: (x: Sumber) => void
  h: HasilSumber
  emas: boolean
  jual: number
  admin: number
}) {
  return (
    <div className={`rounded-2xl p-3 border-2 ${emas ? 'border-emerald-400 bg-emerald-50' : 'border-gray-100 bg-gray-50'}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold">{nama}</span>
        {emas && <span className="text-[10px] bg-emerald-500 text-white rounded-full px-2 py-0.5">TERMURAH</span>}
      </div>
      <Field label="Harga /pcs">
        <NumInput value={v.harga} onChange={(n) => set({ ...v, harga: n })} prefix="¥" />
      </Field>
      <Field label="Ongkir lokal CN (total)">
        <NumInput value={v.ongkirLokal} onChange={(n) => set({ ...v, ongkirLokal: n })} prefix="¥" />
      </Field>
      <Field label={nama === '1688' ? 'Jumlah beli (min. MOQ)' : 'Jumlah beli'}>
        <NumInput value={v.qty} onChange={(n) => set({ ...v, qty: Math.round(n) })} suffix="pcs" />
      </Field>
      {h.ada && (
        <div className="text-sm">
          <Baris label="Barang" nilai={rp(h.barangIdr)} />
          <Baris label="Cargo" nilai={rp(h.cargo)} />
          <Baris label="Total" nilai={rp(h.total)} tebal />
          <Baris label="Modal /pcs" nilai={rp(h.perPcs)} tebal warna="brand" />
          {jual > 0 && (
            <Baris label="Untung /pcs" nilai={rp(jual - h.perPcs - admin)} warna={jual - h.perPcs - admin >= 0 ? 'hijau' : 'merah'} kecil={persen(((jual - h.perPcs - admin) / h.perPcs) * 100)} />
          )}
        </div>
      )}
    </div>
  )
}

// ======================= ONGKIR / CARGO =======================
function KalkOngkir() {
  const { s } = useSettings()
  const [kg, setKg] = useState(10)
  const [p, setP] = useState(0)
  const [l, setL] = useState(0)
  const [t, setT] = useState(0)
  const vol = beratVolume(p, l, t)
  const dihitung = Math.max(kg, vol)
  const hasil = s.maskapai
    .map((m) => ({ m, h: hitungBagasi(m, dihitung) }))
    .sort((a, b) => a.h.biaya - b.h.biaya)
  const cn = Math.ceil(dihitung) * s.cargo_cn_per_kg

  return (
    <Card>
      <Field label="Berat aktual">
        <NumInput value={kg} onChange={setKg} suffix="kg" autoFocus />
      </Field>
      <Field label="Dimensi koli (opsional, untuk berat volume)" hint="Berat volume = P × L × T ÷ 6000. Yang dipakai adalah yang lebih berat.">
        <div className="grid grid-cols-3 gap-2">
          <NumInput value={p} onChange={setP} placeholder="P" suffix="cm" />
          <NumInput value={l} onChange={setL} placeholder="L" suffix="cm" />
          <NumInput value={t} onChange={setT} placeholder="T" suffix="cm" />
        </div>
      </Field>
      {vol > 0 && (
        <p className="text-sm text-gray-600 mb-3">
          Berat volume {angka(vol)}kg → dihitung <b>{angka(dihitung)}kg</b>
        </p>
      )}

      <h3 className="font-semibold mt-2 mb-2">✈️ Thailand → Indonesia ({angka(dihitung)}kg)</h3>
      <div className="space-y-2">
        {hasil.map(({ m, h }, i) => (
          <div key={m.id} className={`rounded-xl p-3 border ${i === 0 ? 'border-emerald-400 bg-emerald-50' : 'border-gray-100 bg-gray-50'}`}>
            <div className="flex justify-between font-medium">
              <span>
                {m.nama} {i === 0 && <span className="text-[10px] bg-emerald-500 text-white rounded-full px-2 py-0.5 ml-1">TERMURAH</span>}
              </span>
              <span className="tabular-nums">{rp(h.biaya)}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>{h.rincian}</span>
              <span>{rp(h.perKg)}/kg</span>
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-400 mt-2">Tarif maskapai adalah perkiraan; perbarui di Pengaturan sesuai harga terbaru.</p>

      <h3 className="font-semibold mt-4 mb-2">📦 China → Indonesia</h3>
      <div className="rounded-xl p-3 bg-gray-50 flex justify-between">
        <span>{Math.ceil(dihitung)}kg × {rp(s.cargo_cn_per_kg)}</span>
        <b className="tabular-nums">{rp(cn)}</b>
      </div>
    </Card>
  )
}

// ======================= JASTIP =======================
function KalkJastip() {
  const { s, tarifTH } = useSettings()
  const [mu, setMu] = useState<MataUang>('THB')
  const [harga, setHarga] = useState(0)
  const [qty, setQty] = useState(1)
  const [berat, setBerat] = useState(0)
  const [feePct, setFeePct] = useState(s.jastip_persen)
  const [feeItem, setFeeItem] = useState(s.jastip_per_item)
  const [cargoKePembeli, setCargoKePembeli] = useState(true)

  const kurs = kursDari(s, mu)
  const barang = Math.round(harga * kurs * qty)
  const cargo = Math.round((berat / 1000) * tarifTH * qty)
  const fee = Math.round((barang * feePct) / 100 + feeItem * qty)
  const total = barang + fee + (cargoKePembeli ? cargo : 0)
  const checkout = Math.min(s.checkout_shopee, total)
  const transfer = total - checkout
  const admin = (checkout * s.admin_shopee_pct) / 100
  const untung = total - barang - cargo - admin

  return (
    <Card>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Harga barang /pcs">
          <div className="flex gap-1">
            <select className={`${inputCls} !w-16 !px-2`} value={mu} onChange={(e) => setMu(e.target.value as MataUang)}>
              <option value="THB">฿</option>
              <option value="CNY">¥</option>
              <option value="IDR">Rp</option>
            </select>
            <NumInput value={harga} onChange={setHarga} autoFocus />
          </div>
        </Field>
        <Field label="Jumlah">
          <NumInput value={qty} onChange={(v) => setQty(Math.max(1, Math.round(v)))} suffix="pcs" />
        </Field>
        <Field label="Fee jastip %">
          <NumInput value={feePct} onChange={setFeePct} suffix="%" />
        </Field>
        <Field label="Fee jastip /item">
          <NumInput value={feeItem} onChange={setFeeItem} prefix="Rp" />
        </Field>
        <Field label="Berat /pcs">
          <NumInput value={berat} onChange={setBerat} suffix="gram" />
        </Field>
        <Field label="Cargo">
          <label className="flex items-center gap-2 py-2.5 text-sm">
            <input type="checkbox" checked={cargoKePembeli} onChange={(e) => setCargoKePembeli(e.target.checked)} />
            Ditagih ke pembeli
          </label>
        </Field>
      </div>

      <div className="rounded-2xl bg-gray-50 p-3">
        <Baris label="Harga barang" nilai={rp(barang)} kecil={`${qty} × ${uang(harga, mu)}`} />
        <Baris label="Fee jastip" nilai={rp(fee)} />
        {cargoKePembeli && <Baris label="Cargo" nilai={rp(cargo)} kecil={`${rp(tarifTH)}/kg`} />}
        <Baris label="Total tagihan pembeli" nilai={rp(total)} tebal warna="brand" />
      </div>
      <div className="rounded-2xl bg-brand-50 p-3 mt-3">
        <Baris label="Checkout di Shopee" nilai={rp(checkout)} />
        <Baris label="Transfer langsung BCA" nilai={rp(transfer)} tebal />
        <Baris label="Potongan admin (dari checkout)" nilai={`−${rp(admin)}`} />
      </div>
      <KotakUntung untung={untung} pctModal={barang + cargo > 0 ? (untung / (barang + cargo)) * 100 : NaN} pctJual={total > 0 ? (untung / total) * 100 : NaN} />
    </Card>
  )
}

import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { rekapPembeli } from '../lib/calc'
import { rp } from '../lib/format'
import { useList } from '../lib/hooks'
import { useSettings } from '../lib/settings'
import type { CapitalEntry, LiveOrder, LiveSession, Product } from '../lib/types'
import { Card, Stat } from '../components/ui'

export default function Beranda() {
  const { s } = useSettings()
  const { data: sesi } = useList<LiveSession>('live_sessions', { order: 'created_at', asc: false })
  const { data: orders } = useList<LiveOrder>('live_orders')
  const { data: produk } = useList<Product>('products')
  const { data: modal } = useList<CapitalEntry>('capital_entries')

  const bulanIni = new Date().toISOString().slice(0, 7)
  const ringkas = useMemo(() => {
    const sesiBulan = sesi.filter((x) => x.created_at.slice(0, 7) === bulanIni)
    let omzet = 0
    let untung = 0
    for (const x of sesiBulan) {
      const os = orders.filter((o) => o.session_id === x.id)
      const per = new Map<string, LiveOrder[]>()
      for (const o of os) per.set(o.customer_id, [...(per.get(o.customer_id) || []), o])
      for (const [cid, items] of per) {
        const r = rekapPembeli(cid, items, { persen: x.jastip_persen, perItem: x.jastip_per_item }, s)
        omzet += r.total
        untung += r.untung
      }
    }
    return { omzet, untung, jumlahLive: sesiBulan.length }
  }, [sesi, orders, s, bulanIni])

  const aktif = sesi.find((x) => x.status === 'aktif')
  const saldo = modal.reduce((a, e) => a + (e.tipe === 'masuk' ? 1 : -1) * Number(e.nominal), 0)
  const nilaiStok = produk.reduce((a, p) => a + Math.max(0, p.stok) * p.modal, 0)
  const stokHabis = produk.filter((p) => p.stok <= 0).length

  return (
    <div className="space-y-4">
      {aktif ? (
        <Link to={'/live/' + aktif.id}>
          <Card className="!bg-red-500 !text-white !border-0">
            <div className="text-xs opacity-80">🔴 Sedang live</div>
            <div className="text-lg font-bold">{aktif.judul}</div>
            <div className="text-sm opacity-90">Ketuk untuk lanjut catat pesanan →</div>
          </Card>
        </Link>
      ) : (
        <Link to="/live">
          <Card className="!bg-brand-500 !text-white !border-0">
            <div className="text-lg font-bold">🔴 Mulai Live Shopee</div>
            <div className="text-sm opacity-90">Catat username & pesanan dengan cepat</div>
          </Card>
        </Link>
      )}

      <div>
        <h3 className="text-sm font-semibold text-gray-500 mb-2">Bulan ini</h3>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Omzet live" nilai={rp(ringkas.omzet)} sub={`${ringkas.jumlahLive} sesi live`} />
          <Stat label="Untung bersih" nilai={<span className="text-emerald-600">{rp(ringkas.untung)}</span>} />
          <Stat label="Saldo modal" nilai={rp(saldo)} />
          <Stat label="Nilai stok" nilai={rp(nilaiStok)} sub={stokHabis ? `${stokHabis} barang stok habis` : `${produk.length} barang`} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-500 mb-2">Kalkulator cepat</h3>
        <div className="grid grid-cols-2 gap-2">
          {[
            ['th', '🇹🇭', 'Harga Thailand', 'Baht → jual + cargo'],
            ['cn', '🇨🇳', 'Taobao vs 1688', 'Bandingkan modal'],
            ['ongkir', '✈️', 'Ongkir / Cargo', 'Bandingkan maskapai'],
            ['jastip', '🛍️', 'Jastip', 'Checkout + transfer'],
          ].map(([t, e, j, d]) => (
            <Link key={t} to={`/hitung?t=${t}`} className="bg-white rounded-2xl border border-brand-100 p-3 active:bg-brand-50">
              <div className="text-2xl">{e}</div>
              <div className="font-semibold text-sm">{j}</div>
              <div className="text-xs text-gray-400">{d}</div>
            </Link>
          ))}
        </div>
      </div>

      <Card>
        <div className="text-sm font-semibold mb-1">Kurs hari ini</div>
        <div className="flex justify-between text-sm">
          <span>¥1 = <b>{rp(s.kurs_cny)}</b></span>
          <span>฿1 = <b>{rp(s.kurs_thb)}</b></span>
        </div>
        <div className="text-xs text-gray-400 mt-1">
          {s.kurs_updated_at ? `Diperbarui ${new Date(s.kurs_updated_at).toLocaleString('id-ID')}` : 'Belum diperbarui otomatis'}
        </div>
      </Card>
    </div>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '../lib/db'
import { useList } from '../lib/hooks'
import { useSettings } from '../lib/settings'
import { rp, tglJam } from '../lib/format'
import type { LiveOrder, LiveSession } from '../lib/types'
import { Btn, Card, Field, Kosong, NumInput, Sheet, TextInput } from '../components/ui'

export default function Live() {
  const nav = useNavigate()
  const { s } = useSettings()
  const { data: sesi } = useList<LiveSession>('live_sessions', { order: 'created_at', asc: false })
  const { data: orders } = useList<LiveOrder>('live_orders')
  const [baru, setBaru] = useState(false)
  const [judul, setJudul] = useState('')
  const [pct, setPct] = useState(0)
  const [perItem, setPerItem] = useState(0)

  function buka() {
    setJudul('Live ' + new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' }))
    setPct(s.jastip_persen)
    setPerItem(s.jastip_per_item)
    setBaru(true)
  }

  async function mulai() {
    const r = await db.insert<LiveSession>('live_sessions', { judul, jastip_persen: pct, jastip_per_item: perItem })
    nav('/live/' + r.id)
  }

  const aktif = sesi.filter((x) => x.status === 'aktif')
  const ringkas = (id: string) => {
    const o = orders.filter((x) => x.session_id === id)
    return {
      pembeli: new Set(o.map((x) => x.customer_id)).size,
      omzet: o.reduce((a, x) => a + x.harga * x.qty, 0),
      pcs: o.reduce((a, x) => a + x.qty, 0),
    }
  }

  return (
    <div className="space-y-3">
      <Btn className="w-full !py-4 text-lg" onClick={buka}>🔴 Mulai Live Baru</Btn>

      {aktif.length > 0 && <h3 className="text-sm font-semibold text-gray-500 pt-2">Sedang berjalan</h3>}
      {aktif.map((x) => (
        <SesiItem key={x.id} x={x} r={ringkas(x.id)} onClick={() => nav('/live/' + x.id)} />
      ))}

      <h3 className="text-sm font-semibold text-gray-500 pt-2">Riwayat</h3>
      {sesi.filter((x) => x.status === 'selesai').length === 0 && <Kosong>Belum ada riwayat live.</Kosong>}
      {sesi
        .filter((x) => x.status === 'selesai')
        .map((x) => (
          <SesiItem key={x.id} x={x} r={ringkas(x.id)} onClick={() => nav('/live/' + x.id)} />
        ))}

      <Sheet open={baru} onClose={() => setBaru(false)} title="Mulai live">
        <Field label="Judul sesi">
          <TextInput value={judul} onChange={(e) => setJudul(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fee jastip %">
            <NumInput value={pct} onChange={setPct} suffix="%" />
          </Field>
          <Field label="Fee jastip /item">
            <NumInput value={perItem} onChange={setPerItem} prefix="Rp" />
          </Field>
        </div>
        <p className="text-xs text-gray-400 mb-3">Isi 0 jika tidak ada fee jastip. Bisa dipakai keduanya sekaligus.</p>
        <Btn className="w-full" onClick={mulai} disabled={!judul.trim()}>Mulai</Btn>
      </Sheet>
    </div>
  )
}

function SesiItem({ x, r, onClick }: { x: LiveSession; r: { pembeli: number; omzet: number; pcs: number }; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full text-left">
      <Card className={x.status === 'aktif' ? '!border-brand-500 border-2' : ''}>
        <div className="flex justify-between">
          <span className="font-semibold">{x.judul}</span>
          {x.status === 'aktif' && <span className="text-xs bg-red-500 text-white rounded-full px-2 py-0.5 animate-pulse h-fit">LIVE</span>}
        </div>
        <div className="text-xs text-gray-400">{tglJam(x.created_at)}</div>
        <div className="text-sm mt-1 text-gray-600">
          {r.pembeli} pembeli · {r.pcs} pcs · <b className="text-brand-600">{rp(r.omzet)}</b>
        </div>
      </Card>
    </button>
  )
}

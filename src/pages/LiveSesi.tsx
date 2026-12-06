import { useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '../lib/db'
import { rekapPembeli, type RekapPembeli } from '../lib/calc'
import { rp, tglJam } from '../lib/format'
import { useList } from '../lib/hooks'
import { useSettings } from '../lib/settings'
import type { Category, Customer, LiveOrder, LiveSession, LiveTagihan, Product } from '../lib/types'
import { Btn, Card, Chip, Kosong, NumInput, Segmen, Sheet, Stat, TextInput, inputCls } from '../components/ui'

export default function LiveSesi() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const { s } = useSettings()
  const { data: sesiList } = useList<LiveSession>('live_sessions')
  const sesi = sesiList.find((x) => x.id === id)
  const { data: orders } = useList<LiveOrder>('live_orders', { eq: { session_id: id }, order: 'created_at' })
  const { data: tagihan } = useList<LiveTagihan>('live_tagihan', { eq: { session_id: id } })
  const { data: customers } = useList<Customer>('customers', { order: 'username' })
  const { data: products } = useList<Product>('products', { order: 'nama' })
  const { data: kategori } = useList<Category>('categories', { order: 'urutan' })
  const [tab, setTab] = useState<'pembeli' | 'barang' | 'log'>('pembeli')
  const [konfirm, setKonfirm] = useState<'selesai' | 'hapus' | null>(null)
  const [toast, setToast] = useState('')

  const fee = { persen: sesi?.jastip_persen ?? 0, perItem: sesi?.jastip_per_item ?? 0 }
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers])

  const rekap: RekapPembeli[] = useMemo(() => {
    const per = new Map<string, LiveOrder[]>()
    for (const o of orders) per.set(o.customer_id, [...(per.get(o.customer_id) || []), o])
    return [...per.entries()].map(([cid, items]) => rekapPembeli(cid, items, fee, s))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, fee.persen, fee.perItem, s])

  const tot = rekap.reduce(
    (a, r) => ({
      total: a.total + r.total,
      modal: a.modal + r.modal,
      admin: a.admin + r.admin,
      untung: a.untung + r.untung,
      transfer: a.transfer + r.transfer,
      pcs: a.pcs + r.qty,
    }),
    { total: 0, modal: 0, admin: 0, untung: 0, transfer: 0, pcs: 0 },
  )

  if (!sesi) return <Kosong>Memuat sesi…</Kosong>
  const aktif = sesi.status === 'aktif'

  function tampilToast(t: string) {
    setToast(t)
    setTimeout(() => setToast(''), 1800)
  }

  const recentUsers = [...orders]
    .reverse()
    .map((o) => o.customer_id)
    .filter((v, i, a) => a.indexOf(v) === i)
    .slice(0, 6)
    .map((cid) => custMap.get(cid))
    .filter(Boolean) as Customer[]

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-semibold">{sesi.judul}</div>
          <div className="text-xs text-gray-400">
            {tglJam(sesi.created_at)}
            {(fee.persen > 0 || fee.perItem > 0) && ` · fee jastip ${fee.persen}% + ${rp(fee.perItem)}/item`}
          </div>
        </div>
        {aktif ? (
          <span className="text-xs bg-red-500 text-white rounded-full px-2 py-0.5 animate-pulse">LIVE</span>
        ) : (
          <span className="text-xs bg-gray-200 text-gray-600 rounded-full px-2 py-0.5">Selesai</span>
        )}
      </div>

      {aktif && (
        <InputCepat
          sessionId={id}
          customers={customers}
          products={products}
          kategori={kategori}
          recentUsers={recentUsers}
          onSaved={tampilToast}
        />
      )}

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Pembeli" nilai={rekap.length} sub={`${tot.pcs} pcs`} />
        <Stat label="Total tagihan" nilai={<span className="text-base">{rp(tot.total)}</span>} />
        <Stat label="Untung" nilai={<span className={`text-base ${tot.untung >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{rp(tot.untung)}</span>} />
      </div>

      <Segmen
        value={tab}
        onChange={setTab}
        opsi={[
          { v: 'pembeli', label: `Per pembeli` },
          { v: 'barang', label: 'Per barang' },
          { v: 'log', label: 'Riwayat' },
        ]}
      />

      {tab === 'pembeli' && (
        <PerPembeli rekap={rekap} custMap={custMap} tagihan={tagihan} sessionId={id} aktif={aktif} onCopy={tampilToast} />
      )}
      {tab === 'barang' && <PerBarang orders={orders} custMap={custMap} />}
      {tab === 'log' && <Riwayat orders={orders} custMap={custMap} aktif={aktif} />}

      {rekap.length > 0 && (
        <Card>
          <div className="text-sm space-y-1">
            <div className="flex justify-between"><span>Total tagihan</span><b>{rp(tot.total)}</b></div>
            <div className="flex justify-between text-gray-500"><span>Total via transfer BCA</span><span>{rp(tot.transfer)}</span></div>
            <div className="flex justify-between text-gray-500"><span>Modal barang</span><span>−{rp(tot.modal)}</span></div>
            <div className="flex justify-between text-gray-500"><span>Admin Shopee (checkout)</span><span>−{rp(tot.admin)}</span></div>
            <div className="flex justify-between font-semibold pt-1 border-t"><span>Untung bersih</span><span className="text-emerald-600">{rp(tot.untung)}</span></div>
          </div>
          {orders.some((o) => !o.modal) && (
            <p className="text-xs text-amber-600 mt-2">⚠️ Ada barang yang modalnya belum diisi, jadi untung terlihat lebih besar. Lengkapi di menu Stok.</p>
          )}
        </Card>
      )}

      <div className="flex gap-2 pt-2">
        {aktif ? (
          <Btn variant="ghost" className="flex-1" onClick={() => setKonfirm('selesai')}>⏹ Selesai live</Btn>
        ) : (
          <Btn variant="ghost" className="flex-1" onClick={() => db.update('live_sessions', id, { status: 'aktif', selesai_at: null })}>
            Buka lagi
          </Btn>
        )}
        <Btn variant="danger" onClick={() => setKonfirm('hapus')}>Hapus</Btn>
      </div>

      <Sheet open={!!konfirm} onClose={() => setKonfirm(null)} title={konfirm === 'hapus' ? 'Hapus sesi live?' : 'Selesaikan live?'}>
        <p className="text-gray-600 mb-4">
          {konfirm === 'hapus'
            ? 'Semua pesanan di sesi ini akan dihapus dan stok dikembalikan.'
            : 'Input pesanan ditutup. Rekap tetap bisa dilihat & dibuka lagi kapan saja.'}
        </p>
        <div className="flex gap-2">
          <Btn variant="ghost" className="flex-1" onClick={() => setKonfirm(null)}>Batal</Btn>
          <Btn
            variant={konfirm === 'hapus' ? 'danger' : 'primary'}
            className="flex-1"
            onClick={async () => {
              if (konfirm === 'hapus') {
                await db.remove('live_sessions', id)
                nav('/live')
              } else {
                await db.update('live_sessions', id, { status: 'selesai', selesai_at: new Date().toISOString() })
              }
              setKonfirm(null)
            }}
          >
            {konfirm === 'hapus' ? 'Hapus' : 'Selesai'}
          </Btn>
        </div>
      </Sheet>

      {toast && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-24 z-50 bg-gray-900 text-white text-sm rounded-full px-4 py-2 shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}

// ================= INPUT CEPAT =================
function InputCepat({
  sessionId,
  customers,
  products,
  kategori,
  recentUsers,
  onSaved,
}: {
  sessionId: string
  customers: Customer[]
  products: Product[]
  kategori: Category[]
  recentUsers: Customer[]
  onSaved: (t: string) => void
}) {
  const [userQ, setUserQ] = useState('')
  const [user, setUser] = useState<Customer | null>(null)
  const [kat, setKat] = useState<string>('semua')
  const [prodQ, setProdQ] = useState('')
  const [prod, setProd] = useState<Product | null>(null)
  const [baruHarga, setBaruHarga] = useState(0)
  const [modeBaru, setModeBaru] = useState(false)
  const [harga, setHarga] = useState(0)
  const [qty, setQty] = useState(1)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const userRef = useRef<HTMLInputElement>(null)
  const prodRef = useRef<HTMLInputElement>(null)

  const uq = userQ.trim().replace(/^@/, '').toLowerCase()
  const userCocok = uq
    ? customers
        .filter((c) => c.username.toLowerCase().includes(uq))
        .sort((a, b) => Number(!a.username.toLowerCase().startsWith(uq)) - Number(!b.username.toLowerCase().startsWith(uq)))
        .slice(0, 6)
    : []
  const userPersis = customers.find((c) => c.username.toLowerCase() === uq)

  const pq = prodQ.trim().toLowerCase()
  const prodCocok = products
    .filter((p) => (kat === 'semua' || p.category_id === kat) && (!pq || p.nama.toLowerCase().includes(pq)))
    .slice(0, 8)
  const prodPersis = products.some((p) => p.nama.toLowerCase() === pq)

  function pilihUser(c: Customer) {
    setUser(c)
    setUserQ('')
    setErr('')
    setTimeout(() => prodRef.current?.focus(), 50)
  }

  async function tambahUser() {
    const nama = userQ.trim().replace(/^@/, '')
    if (!nama) return
    setBusy(true)
    try {
      pilihUser(await db.insert<Customer>('customers', { username: nama }))
    } catch (e: any) {
      setErr(e.message.includes('duplicate') || e.message.includes('sudah ada') ? 'Username sudah terdaftar' : e.message)
    } finally {
      setBusy(false)
    }
  }

  function pilihProd(p: Product) {
    setProd(p)
    setHarga(p.harga_jual)
    setQty(1)
    setProdQ('')
    setModeBaru(false)
  }

  async function tambahProd() {
    const nama = prodQ.trim()
    if (!nama) return
    setBusy(true)
    try {
      const p = await db.insert<Product>('products', {
        nama,
        category_id: kat === 'semua' ? null : kat,
        asal: 'TH',
        mata_uang: 'IDR',
        harga_beli: 0,
        kurs: 1,
        modal: 0,
        harga_jual: baruHarga,
        stok: 0,
      })
      pilihProd(p)
      setBaruHarga(0)
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function simpan() {
    if (!user) return setErr('Pilih / tambah username dulu')
    if (!prod) return setErr('Pilih barang dulu')
    setBusy(true)
    setErr('')
    try {
      await db.insert<LiveOrder>('live_orders', {
        session_id: sessionId,
        customer_id: user.id,
        product_id: prod.id,
        nama_barang: prod.nama,
        harga,
        modal: prod.modal,
        qty,
      })
      onSaved(`✓ @${user.username}: ${prod.nama} ×${qty}`)
      setUser(null)
      setProd(null)
      setQty(1)
      setHarga(0)
      setTimeout(() => userRef.current?.focus(), 50)
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="!border-brand-200 !p-3">
      {/* 1. USER */}
      <div className="text-xs font-semibold text-brand-600 mb-1">1. Username pembeli</div>
      {user ? (
        <div className="flex items-center justify-between rounded-xl bg-brand-50 px-3 py-2.5 mb-2">
          <span className="font-semibold">@{user.username}</span>
          <button className="text-sm text-brand-600" onClick={() => { setUser(null); setTimeout(() => userRef.current?.focus(), 50) }}>Ganti</button>
        </div>
      ) : (
        <div className="mb-2">
          <TextInput
            ref={userRef}
            placeholder="Ketik username…"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            value={userQ}
            onChange={(e) => setUserQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                if (userPersis) pilihUser(userPersis)
                else if (userCocok.length === 1) pilihUser(userCocok[0])
                else tambahUser()
              }
            }}
          />
          {uq ? (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {userCocok.map((c) => (
                <Chip key={c.id} onClick={() => pilihUser(c)}>@{c.username}</Chip>
              ))}
              {!userPersis && (
                <button onClick={tambahUser} disabled={busy} className="shrink-0 rounded-full px-3.5 py-1.5 text-sm bg-emerald-500 text-white">
                  + Tambah @{userQ.trim().replace(/^@/, '')}
                </button>
              )}
            </div>
          ) : (
            recentUsers.length > 0 && (
              <div className="flex gap-1.5 mt-2 overflow-x-auto no-scrollbar">
                <span className="text-xs text-gray-400 self-center shrink-0">Terakhir:</span>
                {recentUsers.map((c) => (
                  <Chip key={c.id} onClick={() => pilihUser(c)}>@{c.username}</Chip>
                ))}
              </div>
            )
          )}
        </div>
      )}

      {/* 2. BARANG */}
      <div className="text-xs font-semibold text-brand-600 mb-1 mt-3">2. Barang</div>
      {prod ? (
        <div className="rounded-xl bg-brand-50 p-3 mb-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold truncate">{prod.nama}</span>
            <button className="text-sm text-brand-600 shrink-0" onClick={() => { setProd(null); setTimeout(() => prodRef.current?.focus(), 50) }}>Ganti</button>
          </div>
          <div className="text-xs text-gray-500 mb-2">Stok {prod.stok}{prod.modal ? ` · modal ${rp(prod.modal)}` : ''}</div>
          <div className="flex gap-2 items-center">
            <NumInput value={harga} onChange={setHarga} prefix="Rp" className="flex-1" />
            <div className="flex items-center gap-1 shrink-0">
              <Btn variant="ghost" className="!px-3.5" onClick={() => setQty(Math.max(1, qty - 1))}>−</Btn>
              <span className="w-7 text-center font-bold text-lg">{qty}</span>
              <Btn variant="ghost" className="!px-3.5" onClick={() => setQty(qty + 1)}>+</Btn>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar mb-2 -mx-1 px-1">
            <Chip aktif={kat === 'semua'} onClick={() => setKat('semua')}>Semua</Chip>
            {kategori.map((k) => (
              <Chip key={k.id} aktif={kat === k.id} onClick={() => setKat(k.id)}>{k.nama}</Chip>
            ))}
          </div>
          <TextInput
            ref={prodRef}
            placeholder="Cari / ketik nama barang…"
            autoComplete="off"
            value={prodQ}
            onChange={(e) => { setProdQ(e.target.value); setModeBaru(false) }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && prodCocok.length === 1) pilihProd(prodCocok[0])
            }}
          />
          <div className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-gray-100 divide-y">
            {prodCocok.map((p) => (
              <button key={p.id} onClick={() => pilihProd(p)} className="w-full flex items-center gap-2 px-3 py-2 text-left active:bg-brand-50">
                <div className="w-9 h-9 rounded-lg bg-brand-50 overflow-hidden shrink-0 flex items-center justify-center">
                  {p.foto_url ? <img src={p.foto_url} alt="" className="w-full h-full object-cover" /> : '🛍️'}
                </div>
                <span className="flex-1 truncate">{p.nama}</span>
                <span className="text-sm text-brand-600 tabular-nums">{rp(p.harga_jual)}</span>
                <span className={`text-xs ${p.stok <= 0 ? 'text-red-500' : 'text-gray-400'}`}>({p.stok})</span>
              </button>
            ))}
            {prodCocok.length === 0 && !pq && <div className="px-3 py-3 text-sm text-gray-400">Belum ada barang di etalase ini.</div>}
          </div>
          {pq && !prodPersis && (
            modeBaru ? (
              <div className="flex gap-2 mt-2">
                <NumInput value={baruHarga} onChange={setBaruHarga} prefix="Rp" placeholder="Harga jual" className="flex-1" autoFocus />
                <Btn onClick={tambahProd} disabled={busy} className="bg-emerald-500">Tambah</Btn>
              </div>
            ) : (
              <button onClick={() => setModeBaru(true)} className="mt-2 w-full rounded-xl px-3 py-2.5 text-sm bg-emerald-500 text-white">
                + Barang baru "{prodQ.trim()}"{kat !== 'semua' && ` di ${kategori.find((k) => k.id === kat)?.nama}`}
              </button>
            )
          )}
        </>
      )}

      {err && <p className="text-sm text-red-600 mt-2">{err}</p>}
      <Btn className="w-full mt-3 !py-3.5 text-lg" disabled={busy || !user || !prod} onClick={simpan}>
        Catat pesanan{prod && harga ? ` · ${rp(harga * qty)}` : ''}
      </Btn>
    </Card>
  )
}

// ================= PER PEMBELI =================
function teksRekap(r: RekapPembeli, username: string, rekening: string) {
  const baris = [`Halo @${username} 💖 Rekap belanja live:`]
  for (const o of r.items) baris.push(`• ${o.nama_barang} x${o.qty} = ${rp(o.harga * o.qty)}`)
  baris.push(`Subtotal: ${rp(r.subtotal)}`)
  if (r.fee) baris.push(`Fee jastip: ${rp(r.fee)}`)
  baris.push(`*Total: ${rp(r.total)}*`)
  baris.push('')
  baris.push(`1) Checkout di Shopee: ${rp(r.checkout)}`)
  if (r.transfer > 0) baris.push(`2) Transfer sisa: *${rp(r.transfer)}*${rekening ? ` ke ${rekening}` : ''}`)
  baris.push('Terima kasih 🙏')
  return baris.join('\n')
}

async function salin(t: string) {
  try {
    await navigator.clipboard.writeText(t)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = t
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
}

function PerPembeli({
  rekap,
  custMap,
  tagihan,
  sessionId,
  aktif,
  onCopy,
}: {
  rekap: RekapPembeli[]
  custMap: Map<string, Customer>
  tagihan: LiveTagihan[]
  sessionId: string
  aktif: boolean
  onCopy: (t: string) => void
}) {
  const { s } = useSettings()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'semua' | 'belum'>('semua')
  if (!rekap.length) return <Kosong>Belum ada pesanan.</Kosong>

  const tg = (cid: string) => tagihan.find((t) => t.customer_id === cid)
  async function toggle(cid: string, field: 'sudah_checkout' | 'sudah_transfer') {
    const t = tg(cid)
    if (t) await db.update('live_tagihan', t.id, { [field]: !t[field] })
    else await db.insert('live_tagihan', { session_id: sessionId, customer_id: cid, [field]: true })
  }

  const list = rekap
    .filter((r) => !q || custMap.get(r.customer_id)?.username.toLowerCase().includes(q.toLowerCase()))
    .filter((r) => {
      if (filter === 'semua') return true
      const t = tg(r.customer_id)
      return !t?.sudah_checkout || (r.transfer > 0 && !t?.sudah_transfer)
    })

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <TextInput placeholder="Cari username…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={`${inputCls} !w-auto`} value={filter} onChange={(e) => setFilter(e.target.value as any)}>
          <option value="semua">Semua</option>
          <option value="belum">Belum lunas</option>
        </select>
      </div>
      {list.map((r) => {
        const c = custMap.get(r.customer_id)
        const t = tg(r.customer_id)
        const lunas = t?.sudah_checkout && (r.transfer === 0 || t?.sudah_transfer)
        return (
          <Card key={r.customer_id} className={`!p-3 ${lunas ? '!bg-emerald-50' : ''}`}>
            <div className="flex justify-between items-center mb-1">
              <span className="font-semibold">@{c?.username ?? '?'} {lunas && '✅'}</span>
              <button
                className="text-xs text-brand-600 bg-brand-50 rounded-full px-3 py-1"
                onClick={async () => {
                  await salin(teksRekap(r, c?.username ?? '', s.rekening))
                  onCopy('📋 Rekap disalin')
                }}
              >
                Salin rekap
              </button>
            </div>
            {r.items.map((o) => (
              <ItemOrder key={o.id} o={o} aktif={aktif} />
            ))}
            <div className="text-sm border-t mt-2 pt-2 space-y-0.5">
              {r.fee > 0 && <div className="flex justify-between text-gray-500"><span>Fee jastip</span><span>{rp(r.fee)}</span></div>}
              <div className="flex justify-between font-semibold"><span>Total</span><span>{rp(r.total)}</span></div>
              <div className="flex justify-between text-gray-500"><span>Checkout Shopee</span><span>{rp(r.checkout)}</span></div>
              <div className="flex justify-between"><span>Transfer BCA</span><b className="text-brand-600">{rp(r.transfer)}</b></div>
            </div>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => toggle(r.customer_id, 'sudah_checkout')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-medium border ${t?.sudah_checkout ? 'bg-emerald-500 text-white border-emerald-500' : 'border-gray-200 text-gray-500'}`}
              >
                {t?.sudah_checkout ? '✓ ' : ''}Checkout
              </button>
              {r.transfer > 0 && (
                <button
                  onClick={() => toggle(r.customer_id, 'sudah_transfer')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-medium border ${t?.sudah_transfer ? 'bg-emerald-500 text-white border-emerald-500' : 'border-gray-200 text-gray-500'}`}
                >
                  {t?.sudah_transfer ? '✓ ' : ''}Transfer
                </button>
              )}
            </div>
          </Card>
        )
      })}
    </div>
  )
}

function ItemOrder({ o, aktif }: { o: LiveOrder; aktif: boolean }) {
  return (
    <div className="flex items-center justify-between text-sm py-0.5 gap-2">
      <span className="flex-1 truncate">{o.nama_barang}</span>
      {aktif ? (
        <span className="flex items-center gap-1 shrink-0">
          <button className="w-6 h-6 rounded bg-gray-100" onClick={() => (o.qty > 1 ? db.update('live_orders', o.id, { qty: o.qty - 1 }) : db.remove('live_orders', o.id))}>
            {o.qty > 1 ? '−' : '🗑'}
          </button>
          <span className="w-5 text-center">{o.qty}</span>
          <button className="w-6 h-6 rounded bg-gray-100" onClick={() => db.update('live_orders', o.id, { qty: o.qty + 1 })}>+</button>
        </span>
      ) : (
        <span className="text-gray-400">×{o.qty}</span>
      )}
      <span className="w-24 text-right tabular-nums shrink-0">{rp(o.harga * o.qty)}</span>
    </div>
  )
}

// ================= PER BARANG =================
function PerBarang({ orders, custMap }: { orders: LiveOrder[]; custMap: Map<string, Customer> }) {
  const grup = new Map<string, { nama: string; qty: number; total: number; pembeli: string[] }>()
  for (const o of orders) {
    const k = o.product_id || o.nama_barang
    const g = grup.get(k) || { nama: o.nama_barang, qty: 0, total: 0, pembeli: [] }
    g.qty += o.qty
    g.total += o.harga * o.qty
    g.pembeli.push(`@${custMap.get(o.customer_id)?.username ?? '?'}${o.qty > 1 ? ` (${o.qty})` : ''}`)
    grup.set(k, g)
  }
  const list = [...grup.values()].sort((a, b) => b.qty - a.qty)
  if (!list.length) return <Kosong>Belum ada pesanan.</Kosong>
  return (
    <div className="space-y-2">
      {list.map((g) => (
        <Card key={g.nama} className="!p-3">
          <div className="flex justify-between">
            <span className="font-medium">{g.nama}</span>
            <span className="font-bold">{g.qty} pcs</span>
          </div>
          <div className="text-xs text-gray-500 mt-1">{g.pembeli.join(', ')}</div>
          <div className="text-sm text-brand-600 mt-1">{rp(g.total)}</div>
        </Card>
      ))}
    </div>
  )
}

// ================= RIWAYAT =================
function Riwayat({ orders, custMap, aktif }: { orders: LiveOrder[]; custMap: Map<string, Customer>; aktif: boolean }) {
  if (!orders.length) return <Kosong>Belum ada pesanan.</Kosong>
  return (
    <Card className="!p-0 divide-y">
      {[...orders].reverse().map((o) => (
        <div key={o.id} className="flex items-center gap-2 px-3 py-2 text-sm">
          <span className="text-xs text-gray-400 w-11 shrink-0">
            {new Date(o.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <span className="flex-1 min-w-0 truncate">
            <b>@{custMap.get(o.customer_id)?.username}</b> {o.nama_barang} ×{o.qty}
          </span>
          <span className="tabular-nums">{rp(o.harga * o.qty)}</span>
          {aktif && (
            <button className="text-red-400 px-1" onClick={() => db.remove('live_orders', o.id)} aria-label="Hapus">✕</button>
          )}
        </div>
      ))}
    </Card>
  )
}

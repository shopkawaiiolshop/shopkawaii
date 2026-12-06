import { forwardRef, useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { formatKetik, parseAngka, persen, rp, angka } from '../lib/format'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`bg-white rounded-2xl shadow-sm border border-brand-100 p-4 ${className}`}>{children}</div>
}

export function Judul({ children, kanan }: { children: ReactNode; kanan?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="font-semibold text-gray-800">{children}</h2>
      {kanan}
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block mb-3">
      <span className="block text-xs font-medium text-gray-500 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-gray-400 mt-1">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function TextInput(props, ref) {
  return <input ref={ref} {...props} className={`${inputCls} ${props.className || ''}`} />
})

/** Input angka gaya Indonesia: 75.000 / 12,5 */
export function NumInput({
  value,
  onChange,
  prefix,
  suffix,
  placeholder = '0',
  className = '',
  autoFocus,
}: {
  value: number
  onChange: (n: number) => void
  prefix?: string
  suffix?: string
  placeholder?: string
  className?: string
  autoFocus?: boolean
}) {
  const [teks, setTeks] = useState(value ? formatKetik(String(value).replace('.', ',')) : '')
  useEffect(() => {
    if (parseAngka(teks) !== value) setTeks(value ? formatKetik(String(value).replace('.', ',')) : '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return (
    <div className={`flex items-center rounded-xl border border-gray-200 bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100 ${className}`}>
      {prefix && <span className="pl-3 text-gray-400 text-sm">{prefix}</span>}
      <input
        inputMode="decimal"
        autoFocus={autoFocus}
        className="w-full min-w-0 bg-transparent px-3 py-2.5 outline-none"
        placeholder={placeholder}
        value={teks}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const t = formatKetik(e.target.value)
          setTeks(t)
          onChange(parseAngka(t))
        }}
      />
      {suffix && <span className="pr-3 text-gray-400 text-sm whitespace-nowrap">{suffix}</span>}
    </div>
  )
}

export function Btn({
  variant = 'primary',
  className = '',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'soft' }) {
  const v = {
    primary: 'bg-brand-500 text-white active:bg-brand-600 disabled:opacity-50',
    soft: 'bg-brand-50 text-brand-700 active:bg-brand-100',
    ghost: 'bg-gray-100 text-gray-700 active:bg-gray-200',
    danger: 'bg-red-50 text-red-600 active:bg-red-100',
  }[variant]
  return <button {...p} className={`rounded-xl px-4 py-2.5 font-medium transition ${v} ${className}`} />
}

export function Chip({ aktif, children, onClick }: { aktif?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm border transition ${
        aktif ? 'bg-brand-500 border-brand-500 text-white' : 'bg-white border-gray-200 text-gray-600'
      }`}
    >
      {children}
    </button>
  )
}

export function Segmen<T extends string>({
  value,
  onChange,
  opsi,
}: {
  value: T
  onChange: (v: T) => void
  opsi: { v: T; label: ReactNode }[]
}) {
  return (
    <div className="flex rounded-xl bg-gray-100 p-1 gap-1">
      {opsi.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={`flex-1 rounded-lg py-1.5 text-sm font-medium transition ${
            value === o.v ? 'bg-white shadow text-brand-700' : 'text-gray-500'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Baris rincian angka */
export function Baris({
  label,
  nilai,
  tebal,
  warna,
  kecil,
}: {
  label: ReactNode
  nilai: ReactNode
  tebal?: boolean
  warna?: 'hijau' | 'merah' | 'brand'
  kecil?: ReactNode
}) {
  const c = warna === 'hijau' ? 'text-emerald-600' : warna === 'merah' ? 'text-red-600' : warna === 'brand' ? 'text-brand-600' : ''
  return (
    <div className={`flex items-start justify-between py-1.5 ${tebal ? 'font-semibold' : ''}`}>
      <span className="text-gray-600">
        {label}
        {kecil && <span className="block text-xs text-gray-400 font-normal">{kecil}</span>}
      </span>
      <span className={`text-right tabular-nums ${c}`}>{nilai}</span>
    </div>
  )
}

/** Kotak hasil untung (nominal + persen) */
export function KotakUntung({ untung, pctModal, pctJual }: { untung: number; pctModal: number; pctJual: number }) {
  const rugi = untung < 0
  return (
    <div className={`rounded-2xl p-4 mt-2 ${rugi ? 'bg-red-50' : 'bg-emerald-50'}`}>
      <div className="text-xs text-gray-500">{rugi ? 'Rugi' : 'Untung'} per pcs</div>
      <div className={`text-2xl font-bold tabular-nums ${rugi ? 'text-red-600' : 'text-emerald-600'}`}>{rp(untung)}</div>
      <div className="text-sm text-gray-600 mt-1">
        {persen(pctModal)} dari modal · margin {persen(pctJual)} dari harga jual
      </div>
    </div>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-5 pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="text-gray-400 text-2xl leading-none px-2" aria-label="Tutup">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Stat({ label, nilai, sub }: { label: string; nilai: ReactNode; sub?: ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-brand-100 p-3">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-lg font-bold tabular-nums">{nilai}</div>
      {sub && <div className="text-xs text-gray-400">{sub}</div>}
    </div>
  )
}

export function Kosong({ children }: { children: ReactNode }) {
  return <div className="text-center text-gray-400 py-8 text-sm">{children}</div>
}

export { angka }

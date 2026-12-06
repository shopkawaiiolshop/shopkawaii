import { NavLink, Outlet, useLocation, Link } from 'react-router-dom'
import { MODE } from '../lib/db'

const NAV = [
  { to: '/', label: 'Beranda', icon: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  { to: '/live', label: 'Live', icon: 'M15 10l5-3v10l-5-3M4 6h11v12H4z' },
  { to: '/hitung', label: 'Hitung', icon: 'M6 3h12v18H6zM9 7h6M9 11h2M13 11h2M9 15h2M13 15h2' },
  { to: '/stok', label: 'Stok', icon: 'M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10' },
  { to: '/modal', label: 'Modal', icon: 'M3 6h18v12H3zM16 12h.01M3 10h18' },
]

const JUDUL: Record<string, string> = {
  '/': 'ShopKawaii',
  '/live': 'Live Shopee',
  '/hitung': 'Kalkulator',
  '/stok': 'Stok Barang',
  '/modal': 'Catatan Modal',
  '/pengaturan': 'Pengaturan',
}

export default function Layout() {
  const { pathname } = useLocation()
  const judul = JUDUL[pathname] ?? (pathname.startsWith('/live/') ? 'Sesi Live' : 'ShopKawaii')
  return (
    <div className="mx-auto max-w-lg min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-brand-500 text-white pt-safe">
        <div className="flex items-center justify-between px-4 h-14">
          <h1 className="text-lg font-bold">{judul}</h1>
          <Link to="/pengaturan" aria-label="Pengaturan" className="p-2 -mr-2">
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
          </Link>
        </div>
        {MODE === 'local' && (
          <div className="bg-amber-100 text-amber-800 text-xs px-4 py-1">
            Mode Lokal: data hanya tersimpan di perangkat ini. Hubungkan Supabase agar tersinkron.
          </div>
        )}
      </header>
      <main className="flex-1 p-4 pb-28">
        <Outlet />
      </main>
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-brand-100 pb-safe">
        <div className="mx-auto max-w-lg grid grid-cols-5">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'text-brand-600 font-semibold' : 'text-gray-400'}`
              }
            >
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
                <path d={n.icon} />
              </svg>
              {n.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

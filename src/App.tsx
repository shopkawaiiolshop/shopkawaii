import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/db'
import { SettingsProvider } from './lib/settings'
import Layout from './components/Layout'
import Login from './pages/Login'
import Beranda from './pages/Beranda'
import Live from './pages/Live'
import LiveSesi from './pages/LiveSesi'
import Hitung from './pages/Hitung'
import Stok from './pages/Stok'
import Modal from './pages/Modal'
import Pengaturan from './pages/Pengaturan'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [siap, setSiap] = useState(!supabase)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSiap(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!siap) return <div className="p-10 text-center text-gray-400">Memuat…</div>
  if (supabase && !session) return <Login />

  return (
    <SettingsProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Beranda />} />
          <Route path="/live" element={<Live />} />
          <Route path="/live/:id" element={<LiveSesi />} />
          <Route path="/hitung" element={<Hitung />} />
          <Route path="/stok" element={<Stok />} />
          <Route path="/modal" element={<Modal />} />
          <Route path="/pengaturan" element={<Pengaturan />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </SettingsProvider>
  )
}

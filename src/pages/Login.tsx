import { useState } from 'react'
import { supabase } from '../lib/db'
import { Btn, Card, Field, TextInput } from '../components/ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  async function masuk(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErr('')
    const { error } = await supabase!.auth.signInWithPassword({ email, password })
    if (error) setErr(error.message === 'Invalid login credentials' ? 'Email atau password salah' : error.message)
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <div className="text-center mb-6">
          <img src="/pwa-192x192.png" alt="" className="w-20 h-20 mx-auto mb-2 rounded-2xl" />
          <h1 className="text-xl font-bold">ShopKawaii</h1>
          <p className="text-sm text-gray-500">Masuk untuk owner & karyawan</p>
        </div>
        <form onSubmit={masuk}>
          <Field label="Email">
            <TextInput type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="Password">
            <TextInput type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          {err && <p className="text-sm text-red-600 mb-3">{err}</p>}
          <Btn className="w-full" disabled={loading}>
            {loading ? 'Memproses…' : 'Masuk'}
          </Btn>
        </form>
      </Card>
    </div>
  )
}

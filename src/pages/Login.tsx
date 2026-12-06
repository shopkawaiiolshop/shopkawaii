import { useState } from 'react'
import { ingatSaya, keEmail, supabase } from '../lib/db'
import { Btn, Card, Field, TextInput } from '../components/ui'

const KEY_USER = 'shopkawaii:username'

export default function Login() {
  const [ingat, setIngat] = useState(ingatSaya.get())
  const [username, setUsername] = useState(() => (ingatSaya.get() ? localStorage.getItem(KEY_USER) || '' : ''))
  const [password, setPassword] = useState('')
  const [lihat, setLihat] = useState(false)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  async function masuk(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    setLoading(true)
    setErr('')
    ingatSaya.set(ingat)
    const { error } = await supabase!.auth.signInWithPassword({ email: keEmail(username), password })
    if (error) {
      setErr(error.message === 'Invalid login credentials' ? 'Username atau password salah' : error.message)
      setLoading(false)
      return
    }
    if (ingat) localStorage.setItem(KEY_USER, username.trim())
    else localStorage.removeItem(KEY_USER)
    // Minta browser (Chrome/Android) menyimpan password untuk autofill berikutnya
    try {
      const W = window as any
      if (ingat && W.PasswordCredential && navigator.credentials) {
        await navigator.credentials.store(new W.PasswordCredential(form))
      }
    } catch {
      /* tidak didukung, abaikan */
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <div className="text-center mb-6">
          <img src="/pwa-192x192.png" alt="" className="w-20 h-20 mx-auto mb-2 rounded-2xl" />
          <h1 className="text-xl font-bold">ShopKawaii</h1>
          <p className="text-sm text-gray-500">Masuk untuk owner & karyawan</p>
        </div>
        <form onSubmit={masuk} method="post" action="#">
          <Field label="Username">
            <TextInput
              id="username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="mis. susanti"
              required
            />
          </Field>
          <Field label="Password">
            <div className="relative">
              <TextInput
                id="password"
                name="password"
                type={lihat ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-16"
                required
              />
              <button
                type="button"
                onClick={() => setLihat(!lihat)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-brand-600 px-2 py-1"
              >
                {lihat ? 'Sembunyi' : 'Lihat'}
              </button>
            </div>
          </Field>
          <label className="flex items-center gap-2 mb-4 text-sm text-gray-600">
            <input type="checkbox" className="w-4 h-4 accent-brand-500" checked={ingat} onChange={(e) => setIngat(e.target.checked)} />
            Ingat saya (tetap masuk di perangkat ini)
          </label>
          {err && <p className="text-sm text-red-600 mb-3">{err}</p>}
          <Btn className="w-full" disabled={loading}>
            {loading ? 'Memproses…' : 'Masuk'}
          </Btn>
        </form>
      </Card>
    </div>
  )
}

'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError('Wrong email or password.')
      setLoading(false)
      return
    }

    router.push('/feed')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-cinema-black flex flex-col items-center justify-center px-6">
      {/* Projector beam */}
      <div
        className="fixed top-0 left-1/2 -translate-x-1/2 pointer-events-none"
        style={{
          width: '1px',
          height: '35vh',
          background: 'linear-gradient(to bottom, rgba(201,168,76,0.5), transparent)',
          filter: 'blur(6px)',
        }}
      />

      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-12">
          <Link href="/">
            <span className="text-xs font-mono tracking-[0.4em] text-cinema-gold uppercase">
              SCREENED
            </span>
          </Link>
        </div>

        {/* Form card */}
        <div className="border border-cinema-border bg-cinema-card p-8">
          <h1 className="text-sm font-mono font-bold text-cinema-cream tracking-wider uppercase mb-8">
            Sign in
          </h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="w-full bg-cinema-dark border border-cinema-border text-cinema-cream font-mono text-sm px-4 py-3 placeholder-cinema-text-muted transition-colors"
                placeholder="you@email.com"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full bg-cinema-dark border border-cinema-border text-cinema-cream font-mono text-sm px-4 py-3 placeholder-cinema-text-muted transition-colors"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="text-xs font-mono text-cinema-gold/80">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-gold w-full bg-cinema-gold text-cinema-black font-mono font-bold text-xs tracking-[0.25em] uppercase py-3 transition-all hover:bg-cinema-gold-light disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? '...' : 'Sign in'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs font-mono text-cinema-text-muted mt-6">
          No account?{' '}
          <Link href="/signup" className="text-cinema-gold hover:text-cinema-gold-light transition-colors">
            Join Screened
          </Link>
        </p>
      </div>
    </div>
  )
}

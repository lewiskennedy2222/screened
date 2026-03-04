'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function SignupPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '')
    if (clean.length < 3) {
      setError('Username must be at least 3 characters (letters, numbers, underscores).')
      setLoading(false)
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      setLoading(false)
      return
    }

    const supabase = createClient()

    // Check username availability
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', clean)
      .maybeSingle()

    if (existing) {
      setError('That username is taken.')
      setLoading(false)
      return
    }

    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username: clean, display_name: clean },
      },
    })

    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }

    router.push('/feed')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-cinema-black flex flex-col items-center justify-center px-6">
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
        <div className="text-center mb-12">
          <Link href="/">
            <span className="text-xs font-mono tracking-[0.4em] text-cinema-gold uppercase">
              SCREENED
            </span>
          </Link>
        </div>

        <div className="border border-cinema-border bg-cinema-card p-8">
          <h1 className="text-sm font-mono font-bold text-cinema-cream tracking-wider uppercase mb-1">
            Join Screened
          </h1>
          <p className="text-xs font-mono text-cinema-text-muted mb-8">
            London beta · Founding Member badge included
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-2">
                Username
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-mono text-cinema-text-muted">
                  @
                </span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  maxLength={20}
                  className="w-full bg-cinema-dark border border-cinema-border text-cinema-cream font-mono text-sm pl-8 pr-4 py-3 placeholder-cinema-text-muted transition-colors"
                  placeholder="yourname"
                />
              </div>
              <p className="text-[10px] font-mono text-cinema-text-muted mt-1">
                Letters, numbers, underscores only
              </p>
            </div>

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
                autoComplete="new-password"
                className="w-full bg-cinema-dark border border-cinema-border text-cinema-cream font-mono text-sm px-4 py-3 placeholder-cinema-text-muted transition-colors"
                placeholder="Min. 8 characters"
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
              {loading ? '...' : 'Create account'}
            </button>
          </form>
        </div>

        {/* Rules reminder */}
        <div className="border border-cinema-border/50 p-4 mt-4">
          <p className="text-[10px] font-mono text-cinema-text-muted leading-relaxed">
            By joining you agree: theatrical cinema only · live photos only ·
            phone off during the film.
          </p>
        </div>

        <p className="text-center text-xs font-mono text-cinema-text-muted mt-6">
          Already a member?{' '}
          <Link href="/login" className="text-cinema-gold hover:text-cinema-gold-light transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}

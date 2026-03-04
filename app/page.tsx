'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

// ─── Data ────────────────────────────────────────────────────────────────────

const FEATURES = [
  { icon: '📍', title: 'Drop your seat', body: 'Check in to any London cinema. Log your screen, row, format. Build a record that actually means something.' },
  { icon: '📷', title: 'Live photo only', body: 'Take your seat photo inside the app, in the moment. No camera roll. No retrospective posts.' },
  { icon: '📵', title: 'Phone goes dark', body: 'Once the film starts, the post locks. Your reaction unlocks after the credits.' },
  { icon: '🏆', title: 'Earn your place', body: '5 visits = Regular. 30 visits = House Name. The leaderboard is public.' },
]

const RULES = [
  'Theatrical cinema only. No streaming.',
  'Photo must be taken live inside the app.',
  'Post window closes when the film starts.',
  'Reaction unlocks after the credits.',
]

const BADGES = [
  { name: 'First IMAX', icon: '⬛' },
  { name: 'Midnight Run', icon: '🌙' },
  { name: 'Opening Night', icon: '🎬' },
  { name: 'House Name', icon: '🏛️' },
  { name: 'Founding Member', icon: '🔑' },
]

// ─── Page ────────────────────────────────────────────────────────────────────

export default function Home() {
  const router = useRouter()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        router.replace('/feed')
      } else {
        setChecking(false)
      }
    })
  }, [router])

  if (checking) {
    return (
      <div className="min-h-screen bg-cinema-black flex items-center justify-center">
        <span className="text-xs font-mono tracking-[0.4em] text-cinema-gold/60 uppercase animate-pulse">
          SCREENED
        </span>
      </div>
    )
  }

  return (
    <main className="bg-cinema-black min-h-screen">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-cinema-black/95 backdrop-blur-md border-b border-cinema-border h-14 flex items-center px-6">
        <div className="max-w-4xl mx-auto w-full flex items-center justify-between">
          <span className="text-xs font-mono tracking-[0.3em] text-cinema-gold uppercase">SCREENED</span>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-xs font-mono text-cinema-text-muted hover:text-cinema-cream transition-colors">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="btn-gold bg-cinema-gold text-cinema-black font-mono font-bold text-xs tracking-[0.2em] uppercase px-5 py-2 hover:bg-cinema-gold-light transition-colors"
            >
              Join
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-24 px-6 text-center relative">
        <div className="fixed top-0 left-1/2 -translate-x-1/2 pointer-events-none" style={{ width: '1px', height: '35vh', background: 'linear-gradient(to bottom, rgba(201,168,76,0.5), transparent)', filter: 'blur(6px)' }} />
        <p className="text-xs font-mono tracking-[0.4em] text-cinema-gold/80 uppercase mb-6">London · Beta</p>
        <h1 className="font-mono font-bold tracking-[0.15em] uppercase mb-5 gold-shimmer" style={{ fontSize: 'clamp(3rem, 12vw, 6rem)', lineHeight: 1 }}>
          SCREENED
        </h1>
        <p className="text-cinema-cream/80 font-light mb-4" style={{ fontSize: 'clamp(1rem, 3vw, 1.4rem)' }}>
          Log the cinema. Own the seat.
        </p>
        <p className="text-cinema-text-muted text-sm mb-10 max-w-sm mx-auto leading-relaxed font-mono">
          For people who still believe in going to the cinema.
        </p>
        <Link href="/signup" className="btn-gold inline-block bg-cinema-gold text-cinema-black font-mono font-bold text-xs tracking-[0.25em] uppercase px-10 py-4 hover:bg-cinema-gold-light transition-colors">
          Join Screened
        </Link>
      </section>

      {/* Ticket mockup */}
      <section className="py-16 px-6">
        <div className="max-w-xs mx-auto border border-cinema-border bg-cinema-card">
          <div className="h-0.5 w-full" style={{ background: 'linear-gradient(90deg, #c9a84c, #e8c97a, #c9a84c)' }} />
          <div className="p-5">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-[9px] font-mono tracking-[0.3em] text-cinema-gold/80 uppercase">SCREENED</p>
                <p className="text-[9px] font-mono text-cinema-text-muted">ADMIT ONE</p>
              </div>
              <span className="text-[9px] font-mono text-cinema-text-muted border border-cinema-border px-2 py-0.5">@mxrks</span>
            </div>
            <p className="text-base font-mono font-bold text-cinema-cream mb-0.5">CONCLAVE</p>
            <p className="text-[10px] font-mono text-cinema-text-muted mb-4">Edward Berger · 2024</p>
            <div className="aspect-video bg-cinema-dark border border-cinema-border mb-4 flex items-center justify-center">
              <p className="text-[10px] font-mono text-cinema-text-muted">SEAT PHOTO · LIVE ONLY</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[['CINEMA', 'Curzon Soho'], ['SCREEN', 'Screen 1'], ['FORMAT', 'Digital 4K'], ['ROW', 'G · 14']].map(([l, v]) => (
                <div key={l}>
                  <p className="text-[9px] font-mono text-cinema-text-muted tracking-widest">{l}</p>
                  <p className="text-xs font-mono text-cinema-cream">{v}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-cinema-border px-5 py-3 flex gap-2">
            {['Digital', 'Regular'].map(b => (
              <span key={b} className="text-[9px] font-mono text-cinema-gold/70 border border-cinema-gold/30 px-2 py-0.5 uppercase">{b}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-6 border-t border-cinema-border">
        <div className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-px bg-cinema-border">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-cinema-black p-7">
              <div className="text-xl mb-3">{f.icon}</div>
              <p className="text-xs font-mono font-bold text-cinema-cream tracking-wider uppercase mb-2">{f.title}</p>
              <p className="text-xs text-cinema-text-muted leading-relaxed font-mono">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Rules */}
      <section className="py-16 px-6">
        <div className="max-w-md mx-auto">
          <p className="text-xs font-mono tracking-[0.4em] text-cinema-gold/80 uppercase mb-6 text-center">The rules</p>
          <div className="border border-cinema-border">
            {RULES.map((r, i) => (
              <div key={i} className="flex gap-4 px-5 py-3 border-b border-cinema-border last:border-b-0">
                <span className="text-xs font-mono text-cinema-gold/50 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                <p className="text-xs font-mono text-cinema-cream/80">{r}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Badges */}
      <section className="py-16 px-6 border-t border-cinema-border">
        <div className="max-w-md mx-auto">
          <p className="text-xs font-mono tracking-[0.4em] text-cinema-gold/80 uppercase mb-6 text-center">Badges</p>
          <div className="flex flex-wrap gap-2 justify-center">
            {BADGES.map(b => (
              <span key={b.name} className="flex items-center gap-1.5 text-[10px] font-mono text-cinema-gold/80 border border-cinema-gold/30 px-3 py-1.5">
                <span>{b.icon}</span>
                <span className="uppercase tracking-widest">{b.name}</span>
              </span>
            ))}
          </div>
          <div className="mt-5 border border-cinema-gold/30 p-4 text-center" style={{ background: 'rgba(201,168,76,0.04)' }}>
            <p className="text-xs font-mono text-cinema-gold mb-1">🔑 Founding Member</p>
            <p className="text-[10px] font-mono text-cinema-text-muted">First year only. Once the window closes, it's gone forever.</p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 border-t border-cinema-border text-center">
        <p className="text-sm font-mono text-cinema-cream/80 mb-2">Not about reviews.</p>
        <p className="text-sm font-mono text-cinema-cream/80 mb-10">About being there.</p>
        <Link href="/signup" className="btn-gold inline-block bg-cinema-gold text-cinema-black font-mono font-bold text-xs tracking-[0.25em] uppercase px-10 py-4 hover:bg-cinema-gold-light transition-colors">
          Join Screened
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-cinema-border px-6 py-8 flex items-center justify-between">
        <span className="text-[10px] font-mono tracking-[0.3em] text-cinema-gold/60 uppercase">SCREENED</span>
        <p className="text-[10px] font-mono text-cinema-text-muted">London only · © {new Date().getFullYear()}</p>
      </footer>
    </main>
  )
}

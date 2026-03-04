'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import LogModal from './LogModal'

type Props = {
  username: string
  profileImage: string | null
}

export default function AppNav({ username, profileImage }: Props) {
  const pathname = usePathname()
  const [logOpen, setLogOpen] = useState(false)

  return (
    <>
      {/* Top bar */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-cinema-black/95 backdrop-blur-md border-b border-cinema-border h-14 flex items-center px-4">
        <div className="max-w-2xl mx-auto w-full flex items-center justify-between">
          <Link href="/feed">
            <span className="text-xs font-mono tracking-[0.3em] text-cinema-gold uppercase">
              SCREENED
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            <NavIcon href="/feed" label="Feed" active={pathname === '/feed'}>
              <GridIcon />
            </NavIcon>
            <NavIcon href="/cinemas" label="Cinemas" active={pathname.startsWith('/cinema')}>
              <MapPinIcon />
            </NavIcon>
            <NavIcon href={`/profile/${username}`} label="Profile" active={pathname.startsWith('/profile')}>
              {profileImage ? (
                <img
                  src={profileImage}
                  alt={username}
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <PersonIcon />
              )}
            </NavIcon>
          </nav>
        </div>
      </header>

      {/* Floating + button */}
      <button
        onClick={() => setLogOpen(true)}
        aria-label="Log a screening"
        className="fixed bottom-8 right-6 z-40 w-14 h-14 bg-cinema-gold text-cinema-black flex items-center justify-center shadow-lg hover:bg-cinema-gold-light transition-colors"
        style={{ boxShadow: '0 0 24px rgba(201,168,76,0.3)' }}
      >
        <span className="text-2xl font-light leading-none">+</span>
      </button>

      {logOpen && <LogModal onClose={() => setLogOpen(false)} />}
    </>
  )
}

function NavIcon({
  href,
  label,
  active,
  children,
}: {
  href: string
  label: string
  active: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`flex items-center justify-center w-10 h-10 transition-colors ${
        active ? 'text-cinema-gold' : 'text-cinema-text-muted hover:text-cinema-cream'
      }`}
    >
      {children}
    </Link>
  )
}

function GridIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="6" height="6" />
      <rect x="11" y="1" width="6" height="6" />
      <rect x="1" y="11" width="6" height="6" />
      <rect x="11" y="11" width="6" height="6" />
    </svg>
  )
}

function MapPinIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M9 1C6.24 1 4 3.24 4 6c0 4 5 11 5 11s5-7 5-11c0-2.76-2.24-5-5-5z" />
      <circle cx="9" cy="6" r="1.5" />
    </svg>
  )
}

function PersonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="9" cy="5" r="3" />
      <path d="M2 17c0-3.87 3.13-7 7-7s7 3.13 7 7" />
    </svg>
  )
}

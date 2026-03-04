import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import ScreeningCard from '@/components/ScreeningCard'
import type { Screening } from '@/lib/types'

type Props = { params: { username: string } }

export default async function ProfilePage({ params }: Props) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', params.username)
    .single()

  if (!profile) notFound()

  const isOwn = user?.id === profile.id

  // Fetch screenings
  const { data: screenings } = await supabase
    .from('screenings')
    .select(`
      *,
      profiles (id, username, profile_image),
      cinemas (id, name, address),
      films (id, title, director, release_year, runtime_minutes),
      screens (id, screen_number, name)
    `)
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false })

  // Fetch badges
  const { data: userBadges } = await supabase
    .from('user_badges')
    .select('*, badges (*)')
    .eq('user_id', profile.id)
    .order('awarded_at', { ascending: false })

  // Compute stats
  const total = screenings?.length ?? 0
  const formatCounts: Record<string, number> = {}
  const cinemaCounts: Record<string, { name: string; count: number }> = {}
  let vibeSum = 0
  let vibeCount = 0
  let thisYear = 0
  const currentYear = new Date().getFullYear()

  for (const s of screenings ?? []) {
    // Formats
    formatCounts[s.format] = (formatCounts[s.format] ?? 0) + 1
    // Cinemas
    if (s.cinemas) {
      const cid = s.cinema_id
      cinemaCounts[cid] = cinemaCounts[cid]
        ? { ...cinemaCounts[cid], count: cinemaCounts[cid].count + 1 }
        : { name: s.cinemas.name, count: 1 }
    }
    // Vibe
    if (s.crowd_vibe) { vibeSum += s.crowd_vibe; vibeCount++ }
    // This year
    if (new Date(s.created_at).getFullYear() === currentYear) thisYear++
  }

  const topFormat = Object.entries(formatCounts).sort((a, b) => b[1] - a[1])[0]
  const topCinema = Object.entries(cinemaCounts).sort((a, b) => b[1].count - a[1].count)[0]
  const avgVibe = vibeCount > 0 ? (vibeSum / vibeCount).toFixed(1) : null

  return (
    <div className="max-w-xl mx-auto">
      {/* Profile header */}
      <div className="px-4 py-5 border-b border-cinema-border">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-cinema-muted border border-cinema-border flex items-center justify-center overflow-hidden shrink-0">
              {profile.profile_image ? (
                <img
                  src={profile.profile_image}
                  alt={profile.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-lg font-mono text-cinema-text-muted">
                  {profile.username[0].toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <h1 className="text-sm font-mono font-bold text-cinema-cream">
                @{profile.username}
              </h1>
              {profile.display_name && profile.display_name !== profile.username && (
                <p className="text-xs font-mono text-cinema-text-muted">{profile.display_name}</p>
              )}
              {profile.bio && (
                <p className="text-xs font-mono text-cinema-cream/60 mt-1 max-w-xs leading-relaxed">
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          {isOwn && (
            <Link
              href="/settings"
              className="text-[10px] font-mono text-cinema-text-muted border border-cinema-border px-3 py-1.5 hover:border-cinema-gold hover:text-cinema-gold transition-colors"
            >
              Edit
            </Link>
          )}
        </div>

        {/* Badges */}
        {userBadges && userBadges.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {userBadges.map((ub) => {
              const b = ub.badges as { name: string; icon: string; slug: string } | null
              if (!b) return null
              return (
                <span
                  key={ub.badge_id}
                  title={b.name}
                  className="text-[9px] font-mono tracking-widest text-cinema-gold/80 border border-cinema-gold/30 px-2 py-0.5 flex items-center gap-1"
                >
                  <span>{b.icon}</span>
                  <span className="uppercase">{b.name}</span>
                </span>
              )
            })}
          </div>
        )}
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-4 border-b border-cinema-border">
        <StatCell label="Total" value={String(total)} />
        <StatCell label="This year" value={String(thisYear)} />
        <StatCell label="Avg vibe" value={avgVibe ?? '—'} />
        <StatCell label="Top format" value={topFormat?.[0] ?? '—'} small />
      </div>

      {topCinema && (
        <div className="px-4 py-3 border-b border-cinema-border flex items-center justify-between">
          <span className="text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase">
            Most visited
          </span>
          <span className="text-xs font-mono text-cinema-cream">
            {topCinema[1].name}
            <span className="text-cinema-text-muted ml-2">{topCinema[1].count}×</span>
          </span>
        </div>
      )}

      {/* Screenings */}
      <div className="border-b border-cinema-border px-4 py-3">
        <p className="text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase">
          Screenings · {total}
        </p>
      </div>

      {screenings && screenings.length > 0 ? (
        <div>
          {(screenings as Screening[]).map((s) => (
            <ScreeningCard key={s.id} screening={s} currentUserId={user?.id} />
          ))}
        </div>
      ) : (
        <div className="px-4 py-16 text-center">
          <p className="text-xs font-mono text-cinema-text-muted leading-relaxed">
            No screenings logged yet.
            {isOwn && (
              <>
                <br />
                Hit the + to log your first.
              </>
            )}
          </p>
        </div>
      )}
    </div>
  )
}

function StatCell({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="text-center py-4 border-r border-cinema-border last:border-r-0">
      <p className={`font-mono font-bold text-cinema-gold ${small ? 'text-xs' : 'text-lg'}`}>
        {value}
      </p>
      <p className="text-[9px] font-mono text-cinema-text-muted tracking-widest uppercase mt-0.5">
        {label}
      </p>
    </div>
  )
}

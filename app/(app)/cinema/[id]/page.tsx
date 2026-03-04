import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import ScreeningCard from '@/components/ScreeningCard'
import type { Screening } from '@/lib/types'

type Props = { params: { id: string } }

export default async function CinemaPage({ params }: Props) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch cinema
  const { data: cinema } = await supabase
    .from('cinemas')
    .select('*')
    .eq('id', params.id)
    .single()

  if (!cinema) notFound()

  // Fetch screens
  const { data: screens } = await supabase
    .from('screens')
    .select('*')
    .eq('cinema_id', params.id)
    .order('screen_number')

  // Fetch recent screenings at this cinema
  const { data: screenings } = await supabase
    .from('screenings')
    .select(`
      *,
      profiles (id, username, profile_image),
      cinemas (id, name, address),
      films (id, title, director, release_year, runtime_minutes),
      screens (id, screen_number, name)
    `)
    .eq('cinema_id', params.id)
    .order('created_at', { ascending: false })
    .limit(30)

  // Fetch leaderboard (top visitors)
  const { data: leaderboard } = await supabase
    .from('cinema_visit_counts')
    .select('user_id, visit_count, profiles (username, profile_image)')
    .eq('cinema_id', params.id)
    .order('visit_count', { ascending: false })
    .limit(10)

  // My visit count at this cinema
  const myVisits = user
    ? leaderboard?.find((l) => l.user_id === user.id)?.visit_count ?? 0
    : 0

  const tierLabel = visitTier(myVisits)

  return (
    <div className="max-w-xl mx-auto">
      {/* Cinema header */}
      <div className="px-4 py-5 border-b border-cinema-border">
        <Link href="/cinemas" className="text-[10px] font-mono text-cinema-text-muted hover:text-cinema-gold transition-colors tracking-widest uppercase mb-3 block">
          ← All cinemas
        </Link>
        <h1 className="text-base font-mono font-bold text-cinema-cream mb-1">{cinema.name}</h1>
        <p className="text-xs font-mono text-cinema-text-muted">{cinema.address}</p>
        {myVisits > 0 && (
          <div className="mt-3 inline-flex items-center gap-2">
            <span className="text-[9px] font-mono tracking-widest text-cinema-gold uppercase border border-cinema-gold/40 px-2 py-0.5">
              {tierLabel}
            </span>
            <span className="text-[10px] font-mono text-cinema-text-muted">
              {myVisits} visit{myVisits !== 1 ? 's' : ''}
            </span>
          </div>
        )}
        {cinema.description && (
          <p className="text-xs font-mono text-cinema-cream/60 mt-3 leading-relaxed">{cinema.description}</p>
        )}
      </div>

      {/* Screens */}
      {screens && screens.length > 0 && (
        <div className="px-4 py-4 border-b border-cinema-border">
          <p className="text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-3">
            Screens
          </p>
          <div className="grid grid-cols-2 gap-2">
            {screens.map((s) => (
              <div key={s.id} className="border border-cinema-border p-3">
                <p className="text-xs font-mono text-cinema-cream">{s.name ?? `Screen ${s.screen_number}`}</p>
                <p className="text-[10px] font-mono text-cinema-text-muted mt-0.5">
                  {s.formats?.join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Leaderboard */}
      {leaderboard && leaderboard.length > 0 && (
        <div className="px-4 py-4 border-b border-cinema-border">
          <p className="text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-3">
            Top visitors
          </p>
          <div className="space-y-2">
            {leaderboard.map((entry, i) => {
              const p = entry.profiles as { username: string; profile_image: string | null } | null
              const tier = visitTier(entry.visit_count)
              return (
                <div key={entry.user_id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-mono text-cinema-text-muted w-4">
                      {i + 1}
                    </span>
                    <Link
                      href={`/profile/${p?.username}`}
                      className="text-xs font-mono text-cinema-cream hover:text-cinema-gold transition-colors"
                    >
                      @{p?.username}
                    </Link>
                    {tier && (
                      <span className="text-[9px] font-mono text-cinema-gold/70 border border-cinema-gold/30 px-1.5 py-0.5">
                        {tier}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-cinema-text-muted">
                    {entry.visit_count}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Seat drop feed */}
      <div className="border-b border-cinema-border px-4 py-3">
        <p className="text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase">
          Recent seat drops · {screenings?.length ?? 0}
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
            No check-ins here yet.
            <br />
            Be the first.
          </p>
        </div>
      )}
    </div>
  )
}

function visitTier(count: number): string | null {
  if (count >= 50) return 'Fixture'
  if (count >= 30) return 'House Name'
  if (count >= 15) return 'Resident'
  if (count >= 5) return 'Regular'
  return null
}

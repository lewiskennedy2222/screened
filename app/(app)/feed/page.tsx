import { createClient } from '@/lib/supabase/server'
import ScreeningCard from '@/components/ScreeningCard'
import type { Screening } from '@/lib/types'

export const revalidate = 60

export default async function FeedPage() {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { data: screenings } = await supabase
    .from('screenings')
    .select(`
      *,
      profiles (id, username, profile_image),
      cinemas (id, name, address),
      films (id, title, director, release_year, runtime_minutes),
      screens (id, screen_number, name)
    `)
    .order('created_at', { ascending: false })
    .limit(40)

  return (
    <div className="max-w-xl mx-auto">
      {/* Page header */}
      <div className="px-4 py-5 border-b border-cinema-border">
        <p className="text-[10px] font-mono tracking-[0.4em] text-cinema-gold/70 uppercase mb-1">
          London · All cinemas
        </p>
        <h1 className="text-sm font-mono font-bold text-cinema-cream tracking-wide">
          Latest seat drops
        </h1>
      </div>

      {/* Feed */}
      {screenings && screenings.length > 0 ? (
        <div>
          {(screenings as Screening[]).map((s) => (
            <ScreeningCard
              key={s.id}
              screening={s}
              currentUserId={user?.id}
            />
          ))}
        </div>
      ) : (
        <EmptyFeed />
      )}
    </div>
  )
}

function EmptyFeed() {
  return (
    <div className="px-4 py-20 text-center">
      <p className="text-2xl mb-4">🎬</p>
      <p className="text-sm font-mono font-bold text-cinema-cream mb-2">
        No screenings yet
      </p>
      <p className="text-xs font-mono text-cinema-text-muted leading-relaxed max-w-xs mx-auto">
        Be the first. Hit the + button, pick a cinema, and drop your seat.
      </p>
    </div>
  )
}

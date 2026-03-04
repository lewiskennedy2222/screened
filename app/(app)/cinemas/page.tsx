import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import type { Cinema } from '@/lib/types'

export default async function CinemasPage() {
  const supabase = createClient()
  const { data: cinemas } = await supabase
    .from('cinemas')
    .select('*')
    .order('name')

  return (
    <div className="max-w-xl mx-auto">
      <div className="px-4 py-5 border-b border-cinema-border">
        <p className="text-[10px] font-mono tracking-[0.4em] text-cinema-gold/70 uppercase mb-1">
          London
        </p>
        <h1 className="text-sm font-mono font-bold text-cinema-cream tracking-wide">
          Cinemas
        </h1>
      </div>

      <div>
        {(cinemas as Cinema[] ?? []).map((cinema) => (
          <Link
            key={cinema.id}
            href={`/cinema/${cinema.id}`}
            className="flex items-center justify-between px-4 py-4 border-b border-cinema-border hover:bg-cinema-card transition-colors"
          >
            <div>
              <p className="text-sm font-mono text-cinema-cream">{cinema.name}</p>
              <p className="text-xs font-mono text-cinema-text-muted">{cinema.address}</p>
            </div>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-cinema-text-muted shrink-0">
              <path d="M4 7h6M7 4l3 3-3 3" />
            </svg>
          </Link>
        ))}
      </div>
    </div>
  )
}

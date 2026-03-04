'use client'

import Link from 'next/link'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Screening } from '@/lib/types'

type Props = {
  screening: Screening
  currentUserId?: string
}

const VIBE_LABELS = ['Dead', 'Quiet', 'Decent', 'Buzzing', 'Electric']

export default function ScreeningCard({ screening, currentUserId }: Props) {
  const [reaction, setReaction] = useState(screening.reaction_text ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const profile = screening.profiles
  const cinema = screening.cinemas
  const film = screening.films
  const screen = screening.screens

  const isOwner = currentUserId === screening.user_id
  const unlockTime = screening.reaction_unlocked_at
    ? new Date(screening.reaction_unlocked_at)
    : null
  const reactionUnlocked = unlockTime ? new Date() >= unlockTime : false
  const canAddReaction = isOwner && reactionUnlocked && !screening.reaction_text

  const timeAgo = formatTimeAgo(new Date(screening.created_at))
  const showtimeStr = new Date(screening.showtime).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })

  async function saveReaction() {
    if (!reaction.trim() || saving) return
    setSaving(true)
    const supabase = createClient()
    await supabase
      .from('screenings')
      .update({ reaction_text: reaction.trim() })
      .eq('id', screening.id)
    setSaving(false)
    setSaved(true)
  }

  return (
    <article className="border-b border-cinema-border bg-cinema-black hover:bg-cinema-card/40 transition-colors">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <Link
          href={`/profile/${profile?.username}`}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
        >
          <div className="w-8 h-8 rounded-full bg-cinema-muted border border-cinema-border flex items-center justify-center overflow-hidden shrink-0">
            {profile?.profile_image ? (
              <img src={profile.profile_image} alt={profile.username} className="w-full h-full object-cover" />
            ) : (
              <span className="text-xs font-mono text-cinema-text-muted">
                {profile?.username?.[0]?.toUpperCase() ?? '?'}
              </span>
            )}
          </div>
          <div>
            <p className="text-xs font-mono text-cinema-cream">@{profile?.username}</p>
            <p className="text-[10px] font-mono text-cinema-text-muted">{timeAgo}</p>
          </div>
        </Link>

        {/* Format badge */}
        <span className="text-[9px] font-mono tracking-widest text-cinema-gold/80 border border-cinema-gold/30 px-2 py-0.5 uppercase">
          {screening.format}
        </span>
      </div>

      {/* Seat photo */}
      <div className="aspect-video bg-cinema-dark overflow-hidden">
        <img
          src={screening.photo_url}
          alt={`Seat at ${cinema?.name}`}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>

      {/* Film + cinema info */}
      <div className="px-4 py-3">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <p className="text-sm font-mono font-bold text-cinema-cream">{film?.title}</p>
            <Link href={`/cinema/${cinema?.id}`} className="text-xs font-mono text-cinema-text-muted hover:text-cinema-gold transition-colors">
              {cinema?.name}
            </Link>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs font-mono text-cinema-cream">{showtimeStr}</p>
            {screen && (
              <p className="text-[10px] font-mono text-cinema-text-muted">
                {screen.name ?? `Screen ${screen.screen_number}`}
              </p>
            )}
          </div>
        </div>

        {/* Meta row */}
        <div className="flex items-center gap-4 mb-3">
          {screening.seat_row && (
            <div>
              <span className="text-[9px] font-mono text-cinema-text-muted tracking-widest uppercase mr-1">Row</span>
              <span className="text-xs font-mono text-cinema-cream">
                {screening.seat_row}{screening.seat_number ? `·${screening.seat_number}` : ''}
              </span>
            </div>
          )}
          {screening.crowd_vibe && (
            <div>
              <span className="text-[9px] font-mono text-cinema-text-muted tracking-widest uppercase mr-1">Vibe</span>
              <span className="text-xs font-mono text-cinema-gold">
                {'█'.repeat(screening.crowd_vibe)}{'░'.repeat(5 - screening.crowd_vibe)}
              </span>
              <span className="text-[9px] font-mono text-cinema-text-muted ml-1">
                {VIBE_LABELS[screening.crowd_vibe - 1]}
              </span>
            </div>
          )}
        </div>

        {/* Reaction */}
        {screening.reaction_text ? (
          <p className="text-xs font-mono text-cinema-cream/80 italic border-l-2 border-cinema-gold/40 pl-3 leading-relaxed">
            "{screening.reaction_text}"
          </p>
        ) : canAddReaction ? (
          <div>
            <textarea
              value={reaction}
              onChange={(e) => setReaction(e.target.value.slice(0, 140))}
              placeholder="One line. That's all."
              rows={2}
              className="w-full bg-cinema-dark border border-cinema-border text-cinema-cream font-mono text-xs px-3 py-2 placeholder-cinema-text-muted resize-none mb-2"
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono text-cinema-text-muted">
                {140 - reaction.length} chars
              </span>
              <button
                onClick={saveReaction}
                disabled={saving || !reaction.trim()}
                className="text-[10px] font-mono text-cinema-gold border border-cinema-gold/40 px-3 py-1 hover:bg-cinema-gold/10 transition-colors disabled:opacity-50"
              >
                {saved ? 'Saved' : saving ? '...' : 'Add reaction'}
              </button>
            </div>
          </div>
        ) : isOwner && !reactionUnlocked && unlockTime ? (
          <p className="text-[10px] font-mono text-cinema-text-muted">
            Reaction unlocks at{' '}
            {unlockTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
          </p>
        ) : null}
      </div>
    </article>
  )
}

function formatTimeAgo(date: Date): string {
  const diff = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

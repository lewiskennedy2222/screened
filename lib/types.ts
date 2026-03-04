export type Profile = {
  id: string
  username: string
  display_name: string | null
  bio: string | null
  profile_image: string | null
  created_at: string
}

export type Cinema = {
  id: string
  name: string
  address: string
  city: string
  description: string | null
  cover_image: string | null
  website: string | null
}

export type Screen = {
  id: string
  cinema_id: string
  screen_number: number
  name: string | null
  capacity: number | null
  formats: string[]
}

export type Film = {
  id: string
  title: string
  director: string | null
  release_year: number | null
  runtime_minutes: number
  poster_url: string | null
  tmdb_id: number | null
}

export type Screening = {
  id: string
  user_id: string
  cinema_id: string
  film_id: string
  screen_id: string | null
  format: string
  showtime: string
  seat_row: string | null
  seat_number: number | null
  crowd_vibe: number | null
  photo_url: string
  reaction_text: string | null
  reaction_unlocked_at: string | null
  created_at: string
  // Joined
  profiles?: Profile
  cinemas?: Cinema
  films?: Film
  screens?: Screen
}

export type Badge = {
  id: string
  slug: string
  name: string
  description: string
  icon: string
  type: string
}

export type UserBadge = {
  user_id: string
  badge_id: string
  awarded_at: string
  badges?: Badge
}

export type CinemaVisitCount = {
  user_id: string
  cinema_id: string
  visit_count: number
}

// For cinema leaderboard
export type LeaderboardEntry = {
  user_id: string
  visit_count: number
  profiles?: Profile
}

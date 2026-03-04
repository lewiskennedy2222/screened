-- ============================================================
-- SCREENED — Full Database Schema
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─── PROFILES ────────────────────────────────────────────────
-- Extends Supabase auth.users
create table profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  username text unique not null,
  display_name text,
  bio text,
  profile_image text,
  created_at timestamptz default now()
);

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into profiles (id, username, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', 'user_' || substr(new.id::text, 1, 8)),
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'username')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ─── CINEMAS ─────────────────────────────────────────────────
create table cinemas (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  address text not null,
  city text not null default 'London',
  description text,
  cover_image text,
  website text,
  created_at timestamptz default now()
);

-- ─── SCREENS ─────────────────────────────────────────────────
create table screens (
  id uuid default gen_random_uuid() primary key,
  cinema_id uuid references cinemas(id) on delete cascade not null,
  screen_number int not null,
  name text, -- e.g. "The Brigitte Bardot Screen"
  capacity int,
  formats text[] default array['Standard'], -- IMAX, 70mm, Dolby, 4K, Standard
  unique(cinema_id, screen_number)
);

-- ─── FILMS ───────────────────────────────────────────────────
create table films (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  director text,
  release_year int,
  runtime_minutes int not null default 120,
  poster_url text,
  tmdb_id int unique, -- for future API integration
  created_at timestamptz default now()
);

-- ─── SCREENINGS (check-ins) ───────────────────────────────────
create table screenings (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  cinema_id uuid references cinemas(id) not null,
  film_id uuid references films(id) not null,
  screen_id uuid references screens(id),
  format text not null default 'Standard',
  showtime timestamptz not null,
  seat_row text, -- e.g. "G"
  seat_number int, -- e.g. 14
  crowd_vibe int check (crowd_vibe between 1 and 5),
  photo_url text not null,
  reaction_text text check (char_length(reaction_text) <= 140),
  reaction_unlocked_at timestamptz, -- computed: showtime + runtime
  created_at timestamptz default now()
);

-- ─── BADGES ──────────────────────────────────────────────────
create table badges (
  id uuid default gen_random_uuid() primary key,
  slug text unique not null,
  name text not null,
  description text not null,
  icon text not null, -- emoji
  type text not null -- format, behaviour, visit_count, founding
);

create table user_badges (
  user_id uuid references auth.users(id) on delete cascade,
  badge_id uuid references badges(id),
  awarded_at timestamptz default now(),
  primary key (user_id, badge_id)
);

-- ─── CINEMA VISIT COUNTS ─────────────────────────────────────
create table cinema_visit_counts (
  user_id uuid references auth.users(id) on delete cascade,
  cinema_id uuid references cinemas(id) on delete cascade,
  visit_count int default 1,
  primary key (user_id, cinema_id)
);

-- Auto-update visit count after each screening
create or replace function update_visit_count()
returns trigger language plpgsql security definer as $$
begin
  insert into cinema_visit_counts (user_id, cinema_id, visit_count)
  values (new.user_id, new.cinema_id, 1)
  on conflict (user_id, cinema_id)
  do update set visit_count = cinema_visit_counts.visit_count + 1;
  return new;
end;
$$;

create trigger on_screening_created
  after insert on screenings
  for each row execute procedure update_visit_count();

-- ─── WAITLIST (from landing page) ────────────────────────────
create table if not exists waitlist (
  id uuid default gen_random_uuid() primary key,
  email text unique not null,
  source text default 'landing_page',
  created_at timestamptz default now()
);

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────

alter table profiles enable row level security;
alter table cinemas enable row level security;
alter table screens enable row level security;
alter table films enable row level security;
alter table screenings enable row level security;
alter table badges enable row level security;
alter table user_badges enable row level security;
alter table cinema_visit_counts enable row level security;
alter table waitlist enable row level security;

-- Profiles: public read, owner write
create policy "Profiles are public" on profiles for select using (true);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

-- Cinemas + screens + films: public read
create policy "Cinemas are public" on cinemas for select using (true);
create policy "Screens are public" on screens for select using (true);
create policy "Films are public" on films for select using (true);

-- Screenings: public read, owner insert/delete
create policy "Screenings are public" on screenings for select using (true);
create policy "Users can insert own screenings" on screenings for insert with check (auth.uid() = user_id);
create policy "Users can update own reaction" on screenings for update using (auth.uid() = user_id);

-- Badges: public read
create policy "Badges are public" on badges for select using (true);
create policy "User badges are public" on user_badges for select using (true);

-- Visit counts: public read
create policy "Visit counts are public" on cinema_visit_counts for select using (true);

-- Waitlist: service role only (managed via API)
create policy "No public access to waitlist" on waitlist for all using (false);

-- ─── STORAGE BUCKETS ─────────────────────────────────────────
-- Run after schema: create in Supabase dashboard Storage tab
-- Bucket name: seat-photos
-- Public: true (so photos are viewable)
-- Allowed MIME: image/jpeg, image/webp
-- Max size: 5MB

-- ─── SEED: BADGES ────────────────────────────────────────────
insert into badges (slug, name, description, icon, type) values
  ('first_imax',       'First IMAX',          'Your first IMAX experience',                   '⬛', 'format'),
  ('first_70mm',       'First 70mm',           'Your first 70mm screening',                    '🎞️', 'format'),
  ('first_dolby',      'First Dolby',          'Your first Dolby Cinema experience',           '🔊', 'format'),
  ('opening_night',    'Opening Night',        'Checked in within 48 hours of release',        '🎬', 'format'),
  ('midnight_run',     'Midnight Run',         'Attended a screening after 23:00',             '🌙', 'behaviour'),
  ('front_row_brave',  'Front Row Brave',      'Sat in Row A twice',                           '👁️', 'behaviour'),
  ('back_row_loyalist','Back Row Loyalist',    'Sat in the back row 5 times',                  '🪑', 'behaviour'),
  ('regular',          'Regular',              '5 visits to the same cinema',                  '⭐', 'visit_count'),
  ('resident',         'Resident',             '15 visits to the same cinema',                 '🏠', 'visit_count'),
  ('house_name',       'House Name',           '30 visits to the same cinema',                 '🏛️', 'visit_count'),
  ('fixture',          'Fixture',              '50 visits to the same cinema',                 '🔩', 'visit_count'),
  ('founding_member',  'Founding Member',      'Joined during the first year. Never again.',   '🔑', 'founding');

-- ─── SEED: LONDON CINEMAS ────────────────────────────────────
insert into cinemas (id, name, address, city, description) values
  ('a0000001-0000-0000-0000-000000000001', 'BFI IMAX',                   'South Bank, Waterloo, London SE1 8XR',      'London', 'London''s largest cinema screen. The definitive IMAX experience.'),
  ('a0000001-0000-0000-0000-000000000002', 'Prince Charles Cinema',      '7 Leicester Pl, London WC2H 7BY',            'London', 'Cult classics, all-nighters, and cheap double bills since 1991.'),
  ('a0000001-0000-0000-0000-000000000003', 'Curzon Soho',                '99 Shaftesbury Ave, London W1D 5DY',         'London', 'The heart of arthouse cinema in Central London.'),
  ('a0000001-0000-0000-0000-000000000004', 'Odeon Leicester Square',     'Leicester Square, London WC2H 7NA',          'London', 'Historic West End flagship. Home of London premieres.'),
  ('a0000001-0000-0000-0000-000000000005', 'Picturehouse Central',       'Corner House St, London W1D 7DH',            'London', 'Six screens in the heart of Piccadilly.'),
  ('a0000001-0000-0000-0000-000000000006', 'Genesis Cinema',             '93-95 Mile End Rd, London E1 4UJ',           'London', 'East London''s independent gem since 1999.'),
  ('a0000001-0000-0000-0000-000000000007', 'Everyman Screen on the Green','83 Upper St, Islington, London N1 0NP',     'London', 'Islington''s beloved neighbourhood cinema.'),
  ('a0000001-0000-0000-0000-000000000008', 'Curzon Bloomsbury',          '1-5 Torrington Pl, London WC1E 7JE',         'London', 'The former Renoir. Bloomsbury''s arthouse institution.'),
  ('a0000001-0000-0000-0000-000000000009', 'Rio Cinema',                 '107 Kingsland High St, London E8 2PB',       'London', 'Dalston''s art deco independent. Properly brilliant programming.'),
  ('a0000001-0000-0000-0000-000000000010', 'Electric Cinema',            '191 Portobello Rd, London W11 2ED',          'London', 'Notting Hill''s legendary cinema. Sofa seats and table service.'),
  ('a0000001-0000-0000-0000-000000000011', 'Barbican Cinema',            'Silk St, London EC2Y 8DS',                   'London', 'World cinema and retrospectives in the Brutalist complex.'),
  ('a0000001-0000-0000-0000-000000000012', 'BFI Southbank',              'Belvedere Rd, London SE1 8XT',               'London', 'Four screens. The UK''s leading film centre on the South Bank.');

-- ─── SEED: SCREENS ───────────────────────────────────────────
insert into screens (cinema_id, screen_number, name, formats) values
  -- BFI IMAX
  ('a0000001-0000-0000-0000-000000000001', 1, 'Main IMAX',        array['IMAX']),
  -- Prince Charles Cinema
  ('a0000001-0000-0000-0000-000000000002', 1, 'Main Screen',      array['Standard', 'Digital 4K']),
  ('a0000001-0000-0000-0000-000000000002', 2, 'Screen 2',         array['Standard']),
  -- Curzon Soho
  ('a0000001-0000-0000-0000-000000000003', 1, 'Screen 1',         array['Standard', 'Digital 4K']),
  ('a0000001-0000-0000-0000-000000000003', 2, 'Screen 2',         array['Standard']),
  ('a0000001-0000-0000-0000-000000000003', 3, 'Screen 3',         array['Standard']),
  -- Odeon Leicester Square
  ('a0000001-0000-0000-0000-000000000004', 1, 'Main Auditorium',  array['Standard', 'Dolby', 'Digital 4K']),
  ('a0000001-0000-0000-0000-000000000004', 2, 'Screen 2',         array['Standard']),
  -- Picturehouse Central
  ('a0000001-0000-0000-0000-000000000005', 1, 'Screen 1',         array['Standard', 'Digital 4K']),
  ('a0000001-0000-0000-0000-000000000005', 2, 'Screen 2',         array['Standard']),
  ('a0000001-0000-0000-0000-000000000005', 3, 'Screen 3',         array['Standard']),
  -- Genesis Cinema
  ('a0000001-0000-0000-0000-000000000006', 1, 'Screen 1',         array['Standard']),
  ('a0000001-0000-0000-0000-000000000006', 2, 'Screen 2',         array['Standard']),
  ('a0000001-0000-0000-0000-000000000006', 3, 'Screen 3',         array['Standard']),
  -- Everyman Screen on the Green
  ('a0000001-0000-0000-0000-000000000007', 1, 'Main Screen',      array['Standard', 'Digital 4K']),
  -- BFI Southbank
  ('a0000001-0000-0000-0000-000000000012', 1, 'NFT1',             array['Standard', '35mm', '70mm']),
  ('a0000001-0000-0000-0000-000000000012', 2, 'NFT2',             array['Standard', '35mm']),
  ('a0000001-0000-0000-0000-000000000012', 3, 'NFT3',             array['Standard']),
  ('a0000001-0000-0000-0000-000000000012', 4, 'Studio',           array['Standard']);

-- ─── SEED: INITIAL FILMS ─────────────────────────────────────
insert into films (title, director, release_year, runtime_minutes) values
  ('Conclave',                    'Edward Berger',        2024, 120),
  ('The Brutalist',               'Brady Corbet',         2024, 215),
  ('Nosferatu',                   'Robert Eggers',        2024, 132),
  ('A Complete Unknown',          'James Mangold',        2024, 141),
  ('Nickel Boys',                 'RaMell Ross',          2024, 140),
  ('Anora',                       'Sean Baker',           2024, 139),
  ('The Substance',               'Coralie Fargeat',      2024, 140),
  ('Emilia Pérez',                'Jacques Audiard',      2024, 130),
  ('Flow',                        'Gints Zilbalodis',     2024, 84),
  ('September 5',                 'Tim Fehlbaum',         2024, 94),
  ('Hard Truths',                 'Mike Leigh',           2024, 97),
  ('One of Them Days',            'Lawrence Lamont',      2025, 98),
  ('Mickey 17',                   'Bong Joon-ho',         2025, 137),
  ('Sinners',                     'Ryan Coogler',         2025, 138),
  ('The Alto Knights',            'Barry Levinson',       2025, 115);

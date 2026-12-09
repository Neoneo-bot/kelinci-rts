-- Supabase Schema untuk Kelinci RTS — Perang Wortel
-- Jalankan di Supabase SQL Editor

create extension if not exists pgcrypto;

-- 1. Tabel Pemain Guest
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null unique,
  username text not null check (char_length(username) between 2 and 16),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Tabel Skor Harian (WIB / Asia/Jakarta)
create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  mode text not null default 'all',
  stage_idx smallint not null default 0 check (stage_idx between 0 and 10),
  score integer not null check (score >= 0 and score <= 100000),
  won boolean not null default false,
  duration_sec integer not null default 0 check (duration_sec >= 0),
  play_date date not null default ((now() at time zone 'Asia/Jakarta')::date),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint scores_unique_player_day_mode unique (player_id, play_date, mode)
);

-- Index untuk query ranking harian cepat
create index if not exists idx_scores_daily_rank
  on public.scores (play_date desc, mode, score desc, updated_at asc);

-- 3. Row Level Security (RLS)
-- Ketat: role anon dari browser tidak diperbolehkan INSERT/UPDATE/DELETE langsung.
-- Seluruh validasi & penulisan skor dilakukan oleh Vercel Serverless Functions menggunakan service_role key.
alter table public.players enable row level security;
alter table public.scores enable row level security;

-- Opsional: izinkan SELECT read-only hanya jika dibutuhkan di masa depan,
-- atau biarkan tertutup penuh karena /api/leaderboard melayani pembacaan secara terkontrol.
drop policy if exists "deny_anon_all_players" on public.players;
create policy "deny_anon_all_players" on public.players
  for all to anon using (false) with check (false);

drop policy if exists "deny_anon_all_scores" on public.scores;
create policy "deny_anon_all_scores" on public.scores
  for all to anon using (false) with check (false);

-- The Vercel API uses service_role for server-side reads and writes.
grant usage on schema public to service_role;
grant select, insert, update on table public.players, public.scores to service_role;

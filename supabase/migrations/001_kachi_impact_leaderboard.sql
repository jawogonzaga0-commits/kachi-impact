-- Kachi Impact: Global Leaderboard & Sortie History schema
-- Applies to Supabase Postgres (public schema) with Row Level Security.

create table if not exists public.impact_leaderboard_runs (
  id bigint primary key generated always as identity,
  player_name text not null,
  score integer not null check (score > 0 and score <= 100000000),
  stage integer not null default 1 check (stage >= 1 and stage <= 999),
  kills integer not null default 0 check (kills >= 0 and kills <= 1000000),
  parts integer not null default 0 check (parts >= 0 and parts <= 100000),
  client_id text,
  created_at timestamptz not null default now(),
  constraint impact_lb_player_name_len check (char_length(btrim(player_name)) between 1 and 20),
  constraint impact_lb_client_id_len check (client_id is null or char_length(client_id) <= 64)
);

create index if not exists impact_lb_score_idx
  on public.impact_leaderboard_runs (score desc, created_at asc);

create index if not exists impact_lb_client_created_idx
  on public.impact_leaderboard_runs (client_id, created_at desc);

alter table public.impact_leaderboard_runs enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert on public.impact_leaderboard_runs to anon, authenticated;

drop policy if exists "Public can read impact leaderboard runs" on public.impact_leaderboard_runs;
create policy "Public can read impact leaderboard runs"
  on public.impact_leaderboard_runs
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can insert impact leaderboard runs" on public.impact_leaderboard_runs;
create policy "Public can insert impact leaderboard runs"
  on public.impact_leaderboard_runs
  for insert
  to anon, authenticated
  with check (
    score > 0
    and score <= 100000000
    and stage >= 1
    and stage <= 999
    and kills >= 0
    and parts >= 0
    and char_length(btrim(player_name)) between 1 and 20
    and (client_id is null or char_length(client_id) <= 64)
  );

notify pgrst, 'reload schema';

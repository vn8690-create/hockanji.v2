-- =============================================================================
-- KANJI QUEST – 日本語冒険 · MILESTONE 5 SUPABASE SCHEMA & RLS MIGRATION PROPOSAL
-- =============================================================================
-- REVIEW-ONLY SQL MIGRATION: Do NOT auto-apply without Owner review in Supabase SQL Editor.
-- Security guarantees:
--   1. Every table enforces Row Level Security (RLS): auth.uid() = user_id.
--   2. Frontend ONLY uses SUPABASE_ANON_KEY (publishable); NEVER expose service_role key.
--   3. Guest Offline mode remains 100% functional when unauthenticated.
-- =============================================================================

-- 1. PLAYER PROFILES (XP, Level, Coins, Streak, Freeze Tokens, SRS Snapshot)
create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null default 'Lữ Khách Nhật Ngữ',
  avatar text not null default '🦊',
  total_xp integer not null default 0 check (total_xp >= 0),
  coins integer not null default 0 check (coins >= 0),
  streak_count integer not null default 0 check (streak_count >= 0),
  streak_last_date text not null default '',
  freeze_tokens integer not null default 0 check (freeze_tokens >= 0 and freeze_tokens <= 3),
  active_level text not null default 'N5' check (active_level in ('N5','N4','N3','N2','N1')),
  claimed_achievements jsonb not null default '[]'::jsonb,
  claimed_session_keys jsonb not null default '[]'::jsonb,
  srs_snapshot jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. LEARNING PROGRESS (Kanji, Vocab, Grammar, Reading mastery by stable entity ID)
create table if not exists public.learning_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_id text not null,
  area text not null check (area in ('kanji','vocabulary','grammar','reading','challenge')),
  jlpt_level text not null check (jlpt_level in ('N5','N4','N3','N2','N1')),
  status text not null default 'learning' check (status in ('learning','mastered')),
  mastery_score integer not null default 0 check (mastery_score >= 0 and mastery_score <= 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, entity_id)
);

-- 3. COMPLETED LESSONS (Idempotent lesson & reading completion records)
create table if not exists public.completed_lessons (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_key text not null,
  area text not null,
  jlpt_level text not null,
  best_accuracy integer not null default 0 check (best_accuracy >= 0 and best_accuracy <= 100),
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_key)
);

-- 4. INCORRECT ANSWERS & REVIEW SCHEDULE (6-stage SRS)
create table if not exists public.review_schedule (
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_id text not null,
  skill text not null,
  jlpt_level text not null,
  label text not null,
  stage integer not null default 0 check (stage >= 0 and stage <= 5),
  mistake_count integer not null default 0 check (mistake_count >= 0),
  next_review_at timestamptz not null default now(),
  last_reviewed_at timestamptz not null default now(),
  primary key (user_id, entity_id)
);

-- 5. PLAYER ACHIEVEMENTS
create table if not exists public.player_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz not null default now(),
  reward_claimed boolean not null default false,
  primary key (user_id, achievement_id)
);

-- 6. GAME HISTORY (Idempotent per user_id + session_key)
create table if not exists public.game_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_key text not null,
  area text not null,
  mode text not null,
  jlpt_level text not null,
  solved integer not null default 0,
  total integer not null default 0,
  accuracy_pct integer not null default 0,
  xp_earned integer not null default 0,
  coins_earned integer not null default 0,
  played_at timestamptz not null default now(),
  unique (user_id, session_key)
);

-- =============================================================================
-- STRICT ROW LEVEL SECURITY (RLS): EACH USER CAN ONLY ACCESS THEIR OWN DATA
-- =============================================================================
alter table public.player_profiles enable row level security;
alter table public.learning_progress enable row level security;
alter table public.completed_lessons enable row level security;
alter table public.review_schedule enable row level security;
alter table public.player_achievements enable row level security;
alter table public.game_history enable row level security;

drop policy if exists "own_player_profiles" on public.player_profiles;
create policy "own_player_profiles" on public.player_profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own_learning_progress" on public.learning_progress;
create policy "own_learning_progress" on public.learning_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own_completed_lessons" on public.completed_lessons;
create policy "own_completed_lessons" on public.completed_lessons
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own_review_schedule" on public.review_schedule;
create policy "own_review_schedule" on public.review_schedule
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own_player_achievements" on public.player_achievements;
create policy "own_player_achievements" on public.player_achievements
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own_game_history" on public.game_history;
create policy "own_game_history" on public.game_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

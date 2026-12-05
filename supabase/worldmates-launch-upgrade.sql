-- ============================================================================
-- WORLDMATES LAUNCH UPGRADE SQL
-- Run once in the Supabase SQL Editor (safe & idempotent: uses IF NOT EXISTS)
-- Note: player_saves.profile (jsonb), player_profiles.avatar (jsonb), and
-- store_entitlements (user_id, product_key, active) already support the
-- modular wardrobe, 4-skill practice progress, and A1-C2 purchase unlocks!
-- This script adds dedicated permanent tables for Verified Certificates & DMs.
-- ============================================================================

-- 1. Permanent Verified Chinese Certificates (A1 -> C2)
create table if not exists public.chinese_certificates (
  serial_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  candidate_name text not null check (char_length(candidate_name) between 1 and 40),
  level text not null check (level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  hsk_band text not null default '',
  total_score integer not null check (total_score between 0 and 800),
  listening_score integer not null default 0,
  reading_score integer not null default 0,
  writing_score integer not null default 0,
  speaking_score integer not null default 0,
  integrity_verified boolean not null default true,
  duration_seconds integer,
  issued_at timestamptz not null default now()
);

alter table public.chinese_certificates add column if not exists integrity_verified boolean not null default true;
alter table public.chinese_certificates add column if not exists duration_seconds integer;

create index if not exists idx_chinese_certificates_user
  on public.chinese_certificates (user_id, issued_at desc);

alter table public.chinese_certificates enable row level security;
revoke all on table public.chinese_certificates from anon, authenticated;
grant select on table public.chinese_certificates to anon, authenticated;
grant insert, update on table public.chinese_certificates to authenticated;

drop policy if exists "Players can read their own certificates" on public.chinese_certificates;
drop policy if exists "Anyone can verify issued certificates" on public.chinese_certificates;
create policy "Anyone can verify issued certificates"
  on public.chinese_certificates for select to anon, authenticated
  using (true);

drop policy if exists "Players can record their own passed certificates" on public.chinese_certificates;
create policy "Players can record their own passed certificates"
  on public.chinese_certificates for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Players can update their own certificates" on public.chinese_certificates;
create policy "Players can update their own certificates"
  on public.chinese_certificates for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Persistent 1-on-1 Private Messages (DM History)
create table if not exists public.private_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null default 'Worldmate' check (char_length(sender_name) <= 32),
  body text not null check (char_length(body) between 1 and 400),
  created_at timestamptz not null default now()
);

create index if not exists idx_private_messages_pair
  on public.private_messages (sender_id, recipient_id, created_at desc);

alter table public.private_messages enable row level security;
revoke all on table public.private_messages from anon, authenticated;
grant select, insert on table public.private_messages to authenticated;

drop policy if exists "Players can read their own DMs" on public.private_messages;
create policy "Players can read their own DMs"
  on public.private_messages for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "Players can send DMs as themselves" on public.private_messages;
create policy "Players can send DMs as themselves"
  on public.private_messages for insert to authenticated
  with check (auth.uid() = sender_id);

-- 3. Helpful index on existing store_entitlements for fast A1-C2 unlock checks
create index if not exists idx_store_entitlements_active
  on public.store_entitlements (user_id, active);

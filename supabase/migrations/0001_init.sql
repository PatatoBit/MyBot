-- MyBot initial schema
-- Service role (server-side) bypasses RLS. No public policies on purpose.

create table if not exists public.knowledge (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  title text not null,
  body text not null,
  updated_at timestamptz not null default now()
);

create index if not exists knowledge_owner_id_idx on public.knowledge (owner_id);

create table if not exists public.answer_cache (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  question_normalized text not null,
  answer text not null,
  hits int not null default 0,
  created_at timestamptz not null default now(),
  unique (owner_id, question_normalized)
);

create index if not exists answer_cache_owner_id_idx on public.answer_cache (owner_id);

alter table public.knowledge enable row level security;
alter table public.answer_cache enable row level security;

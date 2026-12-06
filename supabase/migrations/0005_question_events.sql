-- Typed chat question log for admin review and analytics.

create table if not exists public.question_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  question text not null,
  question_normalized text not null,
  outcome text not null
    check (outcome in ('age', 'cached', 'answered', 'unknown')),
  has_history boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists question_events_owner_created_idx
  on public.question_events (owner_id, created_at desc);

alter table public.question_events enable row level security;

create or replace function public.insert_question_event(
  p_owner uuid,
  p_question text,
  p_question_normalized text,
  p_outcome text,
  p_has_history boolean default false
)
returns uuid
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  if p_outcome not in ('age', 'cached', 'answered', 'unknown') then
    raise exception 'invalid outcome';
  end if;

  insert into public.question_events (
    owner_id,
    question,
    question_normalized,
    outcome,
    has_history
  )
  values (
    p_owner,
    p_question,
    p_question_normalized,
    p_outcome,
    coalesce(p_has_history, false)
  )
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.list_question_events(
  p_owner uuid,
  p_limit int default 100
)
returns table (
  id uuid,
  question text,
  question_normalized text,
  outcome text,
  has_history boolean,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    e.id,
    e.question,
    e.question_normalized,
    e.outcome,
    e.has_history,
    e.created_at
  from public.question_events as e
  where e.owner_id = p_owner
  order by e.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 500));
$$;

revoke all on function public.insert_question_event(uuid, text, text, text, boolean) from public;
revoke all on function public.list_question_events(uuid, int) from public;

grant execute on function public.insert_question_event(uuid, text, text, text, boolean) to anon;
grant execute on function public.list_question_events(uuid, int) to anon;

revoke all on function public.insert_question_event(uuid, text, text, text, boolean) from authenticated;
revoke all on function public.list_question_events(uuid, int) from authenticated;

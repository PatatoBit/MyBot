-- Visitor "Ask Pat" contact requests when the bot cannot answer.

create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  question text not null,
  visitor_email text not null,
  status text not null default 'open'
    check (status in ('open', 'answered', 'dismissed')),
  visitor_answer text,
  knowledge_patch text,
  created_at timestamptz not null default now(),
  answered_at timestamptz
);

create index if not exists contact_requests_owner_status_idx
  on public.contact_requests (owner_id, status, created_at desc);

alter table public.contact_requests enable row level security;

-- Public insert via SECURITY DEFINER RPC (anon key cannot write tables directly).
create or replace function public.insert_contact_request(
  p_owner uuid,
  p_question text,
  p_email text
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
  insert into public.contact_requests (owner_id, question, visitor_email, status)
  values (p_owner, p_question, p_email, 'open')
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.list_contact_requests(
  p_owner uuid,
  p_status text default null
)
returns table (
  id uuid,
  question text,
  visitor_email text,
  status text,
  visitor_answer text,
  knowledge_patch text,
  created_at timestamptz,
  answered_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id,
    r.question,
    r.visitor_email,
    r.status,
    r.visitor_answer,
    r.knowledge_patch,
    r.created_at,
    r.answered_at
  from public.contact_requests as r
  where r.owner_id = p_owner
    and (p_status is null or r.status = p_status)
  order by r.created_at desc;
$$;

create or replace function public.update_contact_request(
  p_owner uuid,
  p_id uuid,
  p_status text,
  p_visitor_answer text default null,
  p_knowledge_patch text default null
)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  updated int;
begin
  if p_status not in ('open', 'answered', 'dismissed') then
    raise exception 'invalid status';
  end if;

  update public.contact_requests as r
  set
    status = p_status,
    visitor_answer = coalesce(p_visitor_answer, r.visitor_answer),
    knowledge_patch = coalesce(p_knowledge_patch, r.knowledge_patch),
    answered_at = case
      when p_status in ('answered', 'dismissed') then coalesce(r.answered_at, now())
      else r.answered_at
    end
  where r.owner_id = p_owner
    and r.id = p_id;

  get diagnostics updated = row_count;
  return updated > 0;
end;
$$;

revoke all on function public.insert_contact_request(uuid, text, text) from public;
revoke all on function public.list_contact_requests(uuid, text) from public;
revoke all on function public.update_contact_request(uuid, uuid, text, text, text) from public;

grant execute on function public.insert_contact_request(uuid, text, text) to anon;
grant execute on function public.list_contact_requests(uuid, text) to anon;
grant execute on function public.update_contact_request(uuid, uuid, text, text, text) to anon;

revoke all on function public.insert_contact_request(uuid, text, text) from authenticated;
revoke all on function public.list_contact_requests(uuid, text) from authenticated;
revoke all on function public.update_contact_request(uuid, uuid, text, text, text) from authenticated;

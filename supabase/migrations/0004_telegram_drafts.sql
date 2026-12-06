-- Pending Telegram draft fields on contact_requests.

alter table public.contact_requests
  add column if not exists telegram_chat_id text,
  add column if not exists pending_visitor_answer text,
  add column if not exists pending_section text,
  add column if not exists pending_knowledge_patch text,
  add column if not exists pending_private boolean not null default false;

drop function if exists public.list_contact_requests(uuid, text);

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
  answered_at timestamptz,
  telegram_chat_id text,
  pending_visitor_answer text,
  pending_section text,
  pending_knowledge_patch text,
  pending_private boolean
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
    r.answered_at,
    r.telegram_chat_id,
    r.pending_visitor_answer,
    r.pending_section,
    r.pending_knowledge_patch,
    r.pending_private
  from public.contact_requests as r
  where r.owner_id = p_owner
    and (p_status is null or r.status = p_status)
  order by r.created_at desc;
$$;

create or replace function public.get_contact_request(
  p_owner uuid,
  p_id uuid
)
returns table (
  id uuid,
  question text,
  visitor_email text,
  status text,
  visitor_answer text,
  knowledge_patch text,
  created_at timestamptz,
  answered_at timestamptz,
  telegram_chat_id text,
  pending_visitor_answer text,
  pending_section text,
  pending_knowledge_patch text,
  pending_private boolean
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
    r.answered_at,
    r.telegram_chat_id,
    r.pending_visitor_answer,
    r.pending_section,
    r.pending_knowledge_patch,
    r.pending_private
  from public.contact_requests as r
  where r.owner_id = p_owner
    and r.id = p_id;
$$;

create or replace function public.set_contact_request_draft(
  p_owner uuid,
  p_id uuid,
  p_chat_id text,
  p_visitor_answer text,
  p_section text,
  p_knowledge_patch text,
  p_private boolean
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
  update public.contact_requests as r
  set
    telegram_chat_id = p_chat_id,
    pending_visitor_answer = p_visitor_answer,
    pending_section = p_section,
    pending_knowledge_patch = p_knowledge_patch,
    pending_private = coalesce(p_private, false)
  where r.owner_id = p_owner
    and r.id = p_id
    and r.status = 'open';

  get diagnostics updated = row_count;
  return updated > 0;
end;
$$;

create or replace function public.clear_contact_request_draft(
  p_owner uuid,
  p_id uuid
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
  update public.contact_requests as r
  set
    telegram_chat_id = null,
    pending_visitor_answer = null,
    pending_section = null,
    pending_knowledge_patch = null,
    pending_private = false
  where r.owner_id = p_owner
    and r.id = p_id;

  get diagnostics updated = row_count;
  return updated > 0;
end;
$$;

revoke all on function public.list_contact_requests(uuid, text) from public;
revoke all on function public.get_contact_request(uuid, uuid) from public;
revoke all on function public.set_contact_request_draft(uuid, uuid, text, text, text, text, boolean) from public;
revoke all on function public.clear_contact_request_draft(uuid, uuid) from public;

grant execute on function public.list_contact_requests(uuid, text) to anon;
grant execute on function public.get_contact_request(uuid, uuid) to anon;
grant execute on function public.set_contact_request_draft(uuid, uuid, text, text, text, text, boolean) to anon;
grant execute on function public.clear_contact_request_draft(uuid, uuid) to anon;

revoke all on function public.list_contact_requests(uuid, text) from authenticated;
revoke all on function public.get_contact_request(uuid, uuid) from authenticated;
revoke all on function public.set_contact_request_draft(uuid, uuid, text, text, text, text, boolean) from authenticated;
revoke all on function public.clear_contact_request_draft(uuid, uuid) from authenticated;

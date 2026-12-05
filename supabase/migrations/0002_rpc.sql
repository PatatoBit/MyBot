-- SECURITY DEFINER RPCs so the server can use the publishable or anon key.
-- RLS stays on, and there are no direct table policies for anon.

create or replace function public.get_knowledge(p_owner uuid)
returns table (
  id uuid,
  title text,
  body text,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select k.id, k.title, k.body, k.updated_at
  from public.knowledge as k
  where k.owner_id = p_owner
  order by k.updated_at desc;
$$;

create or replace function public.get_cached_answer(p_owner uuid, p_q text)
returns table (
  answer text,
  hits int
)
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  return query
  update public.answer_cache as c
  set hits = c.hits + 1
  where c.owner_id = p_owner
    and c.question_normalized = p_q
  returning c.answer, c.hits;
end;
$$;

create or replace function public.put_cached_answer(p_owner uuid, p_q text, p_answer text)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  insert into public.answer_cache (owner_id, question_normalized, answer, hits)
  values (p_owner, p_q, p_answer, 0)
  on conflict (owner_id, question_normalized)
  do update set answer = excluded.answer;
end;
$$;

revoke all on function public.get_knowledge(uuid) from public;
revoke all on function public.get_cached_answer(uuid, text) from public;
revoke all on function public.put_cached_answer(uuid, text, text) from public;

grant execute on function public.get_knowledge(uuid) to anon;
grant execute on function public.get_cached_answer(uuid, text) to anon;
grant execute on function public.put_cached_answer(uuid, text, text) to anon;

revoke all on function public.get_knowledge(uuid) from authenticated;
revoke all on function public.get_cached_answer(uuid, text) from authenticated;
revoke all on function public.put_cached_answer(uuid, text, text) from authenticated;

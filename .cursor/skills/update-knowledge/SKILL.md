---
name: update-knowledge
description: >-
  Update Pat's public chatbot knowledge in MyBot. Edits seed/about-pat.md,
  syncs the live Supabase knowledge row, and keeps chips/guidelines consistent.
  Use when the user asks to update knowledge, add a fact, change about-pat,
  seed knowledge, teach the bot something new, or sync knowledge to Supabase.
---

# Update MyBot knowledge

Public chatbot knowledge for chayapat.me. Source of truth is `seed/about-pat.md`. Live answers come from the Supabase `knowledge` row, not the file alone.

## Rules

- Only put **public-safe** facts in the knowledge file. If unsure, ask before adding.
- Edit `seed/about-pat.md` first. Never update Supabase without updating the file.
- Stay inside existing sections. Prefer the narrowest edit that makes the fact answerable.
- When adding a shareable personal detail, also update **Fun facts** and **Chatbot guidelines** so the model is allowed to say it.
- Do not invent hobbies, partner details, family details, scores, or stories beyond what the user stated.
- Do not commit or push unless the user asks.

## Workflow

```
Progress:
- [ ] 1. Read seed/about-pat.md and find the right section(s)
- [ ] 2. Edit the markdown (and chips/guidelines if needed)
- [ ] 3. Sync live Supabase knowledge
- [ ] 4. Verify the fact is in the live row
- [ ] 5. Tell the user what changed; commit only if asked
```

### 1. Locate the edit

Read `seed/about-pat.md`. Put facts where the chatbot already looks:

| Kind of fact | Where |
| --- | --- |
| Identity, location, teaching | Who Pat is |
| Product / project | Projects |
| Skills | Skills and tools |
| School, awards, scores | Education and achievements |
| Links | How to contact him |
| Light personal detail | Fun facts + Chatbot guidelines |

If the new fact tightens or relaxes a guideline (for example naming a partner), update that guideline in the same edit.

### 2. Edit the file

Keep the voice of the file: short, plain, public-safe. Bump `Last reviewed` only when the user asks for a review pass or the change is a broad refresh.

Also check `src/content/chips.ts` when the fact should change an instant chip answer. Chip answers are separate from the LLM knowledge path.

### 3. Sync Supabase

Constants:

- Knowledge id: `160a2631-5bf7-46f3-bf3f-ae406d48befa`
- Owner id: `60e4637e-2e43-41ee-82d3-e46a550b0f5a`
- Title: `About Pat`
- Supabase project: `mybot` (`ioqwwftxtnacbpimxzsp`)

**Preferred:** `npm run seed` when `.env.local` has `SUPABASE_SERVICE_ROLE_KEY`.

**Fallback:** Supabase MCP `execute_sql` on project `ioqwwftxtnacbpimxzsp`.

Build the update from the trimmed file contents (dollar-quote the body):

```sql
UPDATE knowledge
SET title = 'About Pat',
    body = $knowledge$…trimmed about-pat.md…$knowledge$,
    updated_at = now()
WHERE id = '160a2631-5bf7-46f3-bf3f-ae406d48befa'
RETURNING id, length(body) AS body_length, updated_at;
```

If no row is returned, upsert with `owner_id = '60e4637e-2e43-41ee-82d3-e46a550b0f5a'`.

### 4. Verify

Run a SQL check that the new fact string is present, for example:

```sql
SELECT (body LIKE '%Miyu%') AS has_fact, updated_at
FROM knowledge
WHERE id = '160a2631-5bf7-46f3-bf3f-ae406d48befa';
```

Replace `Miyu` with the distinctive substring from the user's update.

File-only edits without a successful sync leave production answering the old knowledge. Do not claim the bot knows the fact until verify passes.

### 5. Report

Tell the user:

1. What was added or changed in `seed/about-pat.md` (and chips if touched)
2. That live Supabase knowledge was synced (or blocked, with why)
3. Offer commit/push only if they did not already ask

## Related files

- `seed/about-pat.md` — knowledge source
- `scripts/seed.ts` — upsert via service role
- `src/content/chips.ts` — instant chip Q&A
- `src/app/api/admin/knowledge/route.ts` — admin editor API
- `src/lib/llm.ts` — answers only from knowledge text

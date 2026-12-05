# MyBot (build-day MVP)

A single-user public chat page about Chayapat "Pat" Pakham. It answers only from his approved knowledge file, in the first person as Pat, with instant suggestion chips, a contact card for unknown questions, and an exact-match answer cache.

This is a local demo. It is not set up for a public deploy yet.

## Setup

You need Node 20 or newer, a Supabase project, and a small language model key.

1. Install dependencies:

   ```bash
   cd mybot-app
   npm install
   ```

2. Copy the environment file and fill in the values:

   ```bash
   cp .env.example .env.local
   ```

   Leave `OWNER_ID` as the value already in `.env.example`:

   `60e4637e-2e43-41ee-82d3-e46a550b0f5a`

   Add your Supabase project URL and `SUPABASE_ANON_KEY` (the publishable or legacy anon key). The server uses this key only through SECURITY DEFINER RPCs. You can set `SUPABASE_SERVICE_ROLE_KEY` instead or as well, but it is optional. Do not put either key in client code or commit them.

3. In the Supabase SQL editor, run `supabase/migrations/0001_init.sql` and `supabase/migrations/0002_rpc.sql`. You can also apply them through the Supabase MCP if you use that.

4. Seed the knowledge table from `seed/about-pat.md`. If you have `SUPABASE_SERVICE_ROLE_KEY`:

   ```bash
   npm run seed
   ```

   If you only have `SUPABASE_ANON_KEY`, insert the file into `knowledge` with SQL instead (the `npm run seed` script needs the service role key because it writes the table directly).

5. Choose a model provider in `.env.local`.

   - `LLM_PROVIDER=workers-ai` (default): set `CF_ACCOUNT_ID` and `CF_API_TOKEN`. The app calls Cloudflare Workers AI with `@cf/meta/llama-3.1-8b-instruct`.
   - `LLM_PROVIDER=openai-compatible`: set `LLM_BASE_URL` (for example `https://api.openai.com/v1`), `LLM_API_KEY`, and `LLM_MODEL`.

6. Start the app:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). Suggestion chips work even before Supabase or the model is configured. Typed questions need both.

## Optional local editor

Set `ADMIN_PASSWORD` in `.env.local` and open [http://localhost:3000/admin](http://localhost:3000/admin) to edit the knowledge text. Loading the text works with the anon key. Saving still writes the table directly, so it needs `SUPABASE_SERVICE_ROLE_KEY`. This is a local-demo lock only. Add real authentication before any public deploy.

## Useful commands

```bash
npm run dev
npm run seed
npm test
npm run lint
npm run build
```

## What it does

- The whole page is the chat. Chips answer instantly from `src/content/chips.ts`, with no API call.
- Typed questions go to `POST /api/chat`. The question is normalized (lowercase, trimmed, collapsed whitespace, trailing punctuation removed). An exact cache hit returns the saved answer and increments `hits`.
- Otherwise the server loads the `knowledge` row for `OWNER_ID`, asks the model to answer only from that text, and caches good answers.
- If the model replies `UNKNOWN`, the client attaches the `contacts` reply card and the answer is not cached.
- The model may end a normal reply with `CARD:<id>` (allowed ids in `src/content/cards.ts`). The API strips that line, returns `{ answer, card }`, and stores `CARD:<id>` in the cache text so hits keep the card. Chips can set `card` without the model.

## Files to know

- `seed/about-pat.md`: public-safe knowledge, copied from the source file used to write this demo.
- `supabase/migrations/0001_init.sql`: `knowledge` and `answer_cache` tables, with row level security and no public table policies.
- `supabase/migrations/0002_rpc.sql`: `get_knowledge`, `get_cached_answer`, and `put_cached_answer` SECURITY DEFINER functions, with execute granted to `anon`.
- `src/content/chips.ts`, `src/content/contact.ts`, and `src/content/cards.ts`: pre-written chip answers, contact links, and reply-card ids, taken only from the knowledge file.

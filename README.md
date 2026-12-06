# MyBot (Chayapat Pakham)

A single-user public chat page about Chayapat "Pat" Pakham. It answers only from his approved knowledge file, in the first person as Pat, with instant suggestion chips, an Ask Pat form for unknown questions, and an exact-match answer cache.

The site is built for [vinext](https://github.com/cloudflare/vinext) on Cloudflare Workers (Worker name: `chayapat-me`).

## Local development

You need Node 20+, a Supabase project, and model credentials.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy environment templates:

   ```bash
   cp .env.example .env.local
   cp .dev.vars.example .dev.vars
   ```

   Fill in `.env.local` if you still use `npm run dev:next`. For the Worker runtime (`npm run dev`, `npm run preview`), put the same values in `.dev.vars` (never commit either file).

   `OWNER_ID` should stay:

   `60e4637e-2e43-41ee-82d3-e46a550b0f5a`

3. Apply Supabase migrations from `supabase/migrations/` and seed (`npm run seed` when you have `SUPABASE_SERVICE_ROLE_KEY`).

4. Start the app (vinext + workerd):

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). Suggestion chips work without Supabase or the model. Typed questions need both.

## Commands

```bash
npm run dev        # vinext dev server (workerd)
npm run build      # production Worker build
npm run preview    # serve the build locally in workerd
npm run deploy     # build and deploy to Cloudflare Workers
npm run dev:next   # original Next.js dev (optional)
npm test
npm run lint
npm run seed
```

## Deploy to Cloudflare Workers

Deployment uses `cloudflare.config.ts` (source of truth) and `npm run deploy` (`vinext-cloudflare deploy`). The checked-in `wrangler.jsonc` shares the same Worker name for `wrangler` secret commands.

1. Log in (once per machine):

   ```bash
   npx cf auth login
   ```

   In CI, set `CLOUDFLARE_API_TOKEN` with permission to edit Workers. Do not set `account_id` in config unless it is your own account.

2. Set **non-secret** values (optional overrides; defaults for `OWNER_ID` and `LLM_PROVIDER` are already in `cloudflare.config.ts`):

   | Variable | How to set |
   | --- | --- |
   | `OWNER_ID` | Default in config, or override in the dashboard |
   | `LLM_PROVIDER` | Default `workers-ai` in config, or override |
   | `SUPABASE_URL` | See secrets below (stored as a Worker secret binding) |

3. Set **secrets** (repeat for each; use `.dev.vars` locally):

   ```bash
   npx wrangler secret put SUPABASE_URL
   npx wrangler secret put SUPABASE_ANON_KEY
   npx wrangler secret put CF_ACCOUNT_ID
   npx wrangler secret put CF_API_TOKEN
   ```

   Optional (not listed in `cloudflare.config.ts`, so deploy does not require them):

   ```bash
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   npx wrangler secret put LLM_API_KEY
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put CONTACT_FROM_EMAIL
   npx wrangler secret put TELEGRAM_BOT_TOKEN
   npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
   npx wrangler secret put TELEGRAM_ALLOWED_CHAT_ID
   ```

   Optional contact overrides: `CONTACT_TO_EMAIL` (defaults to `pathonscript@gmail.com`), `CONTACT_SITE_URL` (defaults to `https://chayapat.me`).

   After Telegram secrets are set, point the bot webhook at production (use the same secret as `TELEGRAM_WEBHOOK_SECRET`):

   ```bash
   curl -sS "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" \
     -d "url=https://chayapat.me/api/telegram/webhook" \
     -d "secret_token=$TELEGRAM_WEBHOOK_SECRET"
   ```

   Message the bot `/start` to see your chat id, then set `TELEGRAM_ALLOWED_CHAT_ID` to that value.

   Equivalent Cloudflare CLI:

   ```bash
   npx cf workers secrets update SUPABASE_ANON_KEY
   ```

4. Build and deploy:

   ```bash
   npm run deploy
   ```

5. Attach `chayapat.me` and `www.chayapat.me` in the Cloudflare dashboard (not in repo config). Middleware **301 redirects** `www.chayapat.me` to `https://chayapat.me` with the same path and query (`src/middleware.ts`).

## Environment reference

| Name | Required | Notes |
| --- | --- | --- |
| `SUPABASE_URL` | Yes | Worker secret binding |
| `SUPABASE_ANON_KEY` | Yes | Or `SUPABASE_SERVICE_ROLE_KEY` |
| `OWNER_ID` | Yes | Default Pat id in config |
| `LLM_PROVIDER` | Yes | `workers-ai` (default) or `openai-compatible` |
| `CF_ACCOUNT_ID` | For Workers AI | Secret |
| `CF_API_TOKEN` | For Workers AI | Secret |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | OpenAI-compatible | Optional text/secret bindings |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Admin save and `npm run seed` |
| `ADMIN_PASSWORD` | Optional | `/admin` outside dev |
| `RESEND_API_KEY` | For Ask Pat | Notify + visitor reply emails |
| `CONTACT_FROM_EMAIL` | For Ask Pat | Verified Resend from address |
| `CONTACT_TO_EMAIL` | Optional | Inbox notify target (default Pat Gmail) |
| `CONTACT_SITE_URL` | Optional | Used in notify links (default chayapat.me) |
| `TELEGRAM_BOT_TOKEN` | Optional | Ask Pat phone replies via Telegram |
| `TELEGRAM_WEBHOOK_SECRET` | Optional | Must match `setWebhook` secret_token |
| `TELEGRAM_ALLOWED_CHAT_ID` | Optional | Only this Telegram chat can answer |

Server code reads Worker bindings via `cloudflare:workers` (`src/lib/env.ts`).

## What it does

- The whole page is the chat. Chips answer instantly from `src/content/chips.ts`, with no API call.
- Typed questions go to `POST /api/chat` (normalize, cache, model, optional cards).
- Every typed question is logged to Supabase `question_events` and the Cloudflare Analytics Engine dataset `chat_questions` (chips are not logged).
- Browse recent typed questions on `/admin` → Questions. Unknown answers show an Ask Pat form (`POST /api/contact`) that emails Pat and lands in the Inbox tab.
- Publishing an inbox answer can AI-draft a knowledge patch, email the visitor, and merge into live Supabase knowledge.
- With Telegram configured, new Ask Pat notes also ping your bot; reply in chat, then `/publish`, `/email`, or `/dismiss`.
- `POST /api/admin/knowledge` edits knowledge when configured.

## Files to know

- `cloudflare.config.ts`: Worker name, compatibility, bindings.
- `vite.config.ts`: vinext + Cloudflare Vite plugin.
- `seed/about-pat.md`: public-safe knowledge.
- `supabase/migrations/`: schema and RPCs.
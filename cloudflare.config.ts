import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "chayapat-me",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-05",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      CHAT_ANALYTICS: bindings.analyticsEngineDataset({
        name: "chat_questions",
      }),
      OWNER_ID: bindings.text("60e4637e-2e43-41ee-82d3-e46a550b0f5a"),
      LLM_PROVIDER: bindings.text("workers-ai"),
      CONTACT_FROM_EMAIL: bindings.text("Pat <hello@chayapat.me>"),
      CONTACT_TO_EMAIL: bindings.text("hello@chayapat.me"),
      SUPABASE_URL: bindings.secret(),
      SUPABASE_ANON_KEY: bindings.secret(),
      CF_ACCOUNT_ID: bindings.secret(),
      CF_API_TOKEN: bindings.secret(),
      RESEND_API_KEY: bindings.secret(),
      TELEGRAM_BOT_TOKEN: bindings.secret(),
      TELEGRAM_WEBHOOK_SECRET: bindings.secret(),
      // Chat id is not secret; keep as text so dashboard/local config stay aligned.
      TELEGRAM_ALLOWED_CHAT_ID: bindings.text("7793829495"),
      LLM_BASE_URL: bindings.text(""),
      LLM_MODEL: bindings.text(""),
      // Optional: ADMIN_PASSWORD, SUPABASE_SERVICE_ROLE_KEY — set in dashboard
      // when needed; omitted here so deploy does not require them.
    },
  }),
});
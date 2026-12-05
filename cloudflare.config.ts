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
      OWNER_ID: bindings.text("60e4637e-2e43-41ee-82d3-e46a550b0f5a"),
      LLM_PROVIDER: bindings.text("workers-ai"),
      SUPABASE_URL: bindings.secret(),
      SUPABASE_ANON_KEY: bindings.secret(),
      CF_ACCOUNT_ID: bindings.secret(),
      CF_API_TOKEN: bindings.secret(),
      LLM_BASE_URL: bindings.text(""),
      LLM_MODEL: bindings.text(""),
      // Optional at runtime (admin, openai-compatible, seed): set with
      // `wrangler secret put` when needed; omit from env so deploy does not require them.
    },
  }),
});
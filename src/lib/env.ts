import { env as workerBindings } from "cloudflare:workers";

function read(name: string): string | undefined {
  const fromWorker = workerBindings[name as keyof typeof workerBindings];
  const raw =
    typeof fromWorker === "string" ? fromWorker : process.env[name];
  if (raw === undefined) return undefined;
  const trimmed = String(raw).trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export type SupabaseConfig = {
  url: string;
  apiKey: string;
  ownerId: string;
};

export type LlmConfig =
  | {
      provider: "workers-ai";
      accountId: string;
      apiToken: string;
    }
  | {
      provider: "openai-compatible";
      baseUrl: string;
      apiKey: string;
      model: string;
    };

export function getSupabaseConfig():
  | { ok: true; config: SupabaseConfig }
  | { ok: false; error: string } {
  const url = read("SUPABASE_URL");
  const apiKey = read("SUPABASE_ANON_KEY") ?? read("SUPABASE_SERVICE_ROLE_KEY");
  const ownerId = read("OWNER_ID");

  if (!url || !apiKey || !ownerId) {
    return {
      ok: false,
      error:
        "Chat is not configured yet. Add SUPABASE_URL, SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY), and OWNER_ID to .env.local. Suggestion chips still work without this.",
    };
  }

  return { ok: true, config: { url, apiKey, ownerId } };
}

export function getLlmConfig():
  | { ok: true; config: LlmConfig }
  | { ok: false; error: string } {
  const provider = (read("LLM_PROVIDER") ?? "workers-ai").toLowerCase();

  if (provider === "openai-compatible") {
    const baseUrl = read("LLM_BASE_URL");
    const apiKey = read("LLM_API_KEY");
    const model = read("LLM_MODEL");
    if (!baseUrl || !apiKey || !model) {
      return {
        ok: false,
        error:
          "The language model is not configured yet. For LLM_PROVIDER=openai-compatible, set LLM_BASE_URL, LLM_API_KEY, and LLM_MODEL in .env.local. Suggestion chips still work.",
      };
    }
    return {
      ok: true,
      config: { provider: "openai-compatible", baseUrl, apiKey, model },
    };
  }

  if (provider === "workers-ai") {
    const accountId = read("CF_ACCOUNT_ID");
    const apiToken = read("CF_API_TOKEN");
    if (!accountId || !apiToken) {
      return {
        ok: false,
        error:
          "The language model is not configured yet. For LLM_PROVIDER=workers-ai, set CF_ACCOUNT_ID and CF_API_TOKEN in .env.local. Suggestion chips still work.",
      };
    }
    return { ok: true, config: { provider: "workers-ai", accountId, apiToken } };
  }

  return {
    ok: false,
    error:
      "The language model is not configured yet. Set LLM_PROVIDER to workers-ai or openai-compatible in .env.local. Suggestion chips still work.",
  };
}

export function getAdminPassword(): string | undefined {
  return read("ADMIN_PASSWORD");
}

/** Local-only: skip admin password while developing. Never enable this in production. */
export function isDevAdminOpen(): boolean {
  if (process.env.NODE_ENV === "development") return true;
  const flag = read("DEV_OPEN_ADMIN")?.toLowerCase();
  return flag === "1" || flag === "true" || flag === "yes";
}

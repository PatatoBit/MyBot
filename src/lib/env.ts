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
  // Prefer service role when present so admin/Telegram knowledge writes work.
  // Anon still works for chat via SECURITY DEFINER RPCs.
  const apiKey = read("SUPABASE_SERVICE_ROLE_KEY") ?? read("SUPABASE_ANON_KEY");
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

export type ContactEmailConfig = {
  apiKey: string;
  fromEmail: string;
  toEmail: string;
  siteUrl: string;
};

export function getContactEmailConfig():
  | { ok: true; config: ContactEmailConfig }
  | { ok: false; error: string } {
  const apiKey = read("RESEND_API_KEY");
  const fromEmail = read("CONTACT_FROM_EMAIL");
  const toEmail = read("CONTACT_TO_EMAIL") ?? "pathonscript@gmail.com";
  const siteUrl = (read("CONTACT_SITE_URL") ?? "https://chayapat.me").replace(
    /\/+$/,
    "",
  );

  if (!apiKey || !fromEmail) {
    return {
      ok: false,
      error:
        "Contact email is not configured yet. Set RESEND_API_KEY and CONTACT_FROM_EMAIL.",
    };
  }

  return {
    ok: true,
    config: { apiKey, fromEmail, toEmail, siteUrl },
  };
}

/** Local-only: skip admin password while developing. Never enable this in production. */
export function isDevAdminOpen(): boolean {
  if (process.env.NODE_ENV === "development") return true;
  const flag = read("DEV_OPEN_ADMIN")?.toLowerCase();
  return flag === "1" || flag === "true" || flag === "yes";
}

export type TelegramConfig = {
  botToken: string;
  webhookSecret: string;
  allowedChatId: string;
};

export function getTelegramConfig():
  | { ok: true; config: TelegramConfig }
  | { ok: false; error: string } {
  const botToken = read("TELEGRAM_BOT_TOKEN");
  const webhookSecret = read("TELEGRAM_WEBHOOK_SECRET");
  const allowedChatId = read("TELEGRAM_ALLOWED_CHAT_ID");

  if (!botToken || !webhookSecret || !allowedChatId) {
    return {
      ok: false,
      error:
        "Telegram is not configured. Set TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, and TELEGRAM_ALLOWED_CHAT_ID.",
    };
  }

  return {
    ok: true,
    config: { botToken, webhookSecret, allowedChatId },
  };
}

/** Soft read for optional notify (contact form still works without Telegram). */
export function getTelegramConfigOptional(): TelegramConfig | null {
  const result = getTelegramConfig();
  return result.ok ? result.config : null;
}

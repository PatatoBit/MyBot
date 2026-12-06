import type { SupabaseClient } from "@supabase/supabase-js";
import { buildVisitorReplyEmail, sendEmail } from "./email";
import {
  getContactEmailConfig,
  getSupabaseConfig,
  type ContactEmailConfig,
  type SupabaseConfig,
} from "./env";
import {
  FALLBACK_SECTION,
  mergeKnowledgePatch,
} from "./knowledge-patch";
import {
  clearContactRequestDraft,
  createServerClient,
  getContactRequest,
  getKnowledge,
  updateContactRequest,
} from "./supabase";

export type PublishContactResult =
  | { ok: true; warning?: string }
  | { ok: false; error: string; status?: number };

async function loadConfigs(): Promise<
  | {
      ok: true;
      supabaseConfig: SupabaseConfig;
      emailConfig: ContactEmailConfig;
      supabase: SupabaseClient;
    }
  | { ok: false; error: string; status: number }
> {
  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig.ok) {
    return { ok: false, error: supabaseConfig.error, status: 503 };
  }
  const emailConfig = getContactEmailConfig();
  if (!emailConfig.ok) {
    return { ok: false, error: emailConfig.error, status: 503 };
  }
  return {
    ok: true,
    supabaseConfig: supabaseConfig.config,
    emailConfig: emailConfig.config,
    supabase: createServerClient(supabaseConfig.config),
  };
}

export async function dismissContactRequest(
  id: string,
): Promise<PublishContactResult> {
  const configs = await loadConfigs();
  if (!configs.ok) {
    return { ok: false, error: configs.error, status: configs.status };
  }

  const row = await getContactRequest(
    configs.supabase,
    configs.supabaseConfig.ownerId,
    id,
  );
  if (row.error) {
    return { ok: false, error: "Could not load that contact request.", status: 500 };
  }
  if (!row.data) {
    return { ok: false, error: "Request not found.", status: 404 };
  }
  if (row.data.status !== "open") {
    return { ok: false, error: "That request is already closed.", status: 409 };
  }

  const updated = await updateContactRequest(
    configs.supabase,
    configs.supabaseConfig.ownerId,
    id,
    "dismissed",
  );
  if (updated.error || !updated.ok) {
    return { ok: false, error: "Could not dismiss that request.", status: 500 };
  }

  await clearContactRequestDraft(
    configs.supabase,
    configs.supabaseConfig.ownerId,
    id,
  );

  return { ok: true };
}

export async function publishContactRequest(input: {
  id: string;
  visitorAnswer: string;
  section?: string;
  knowledgePatch?: string;
  skipKnowledge?: boolean;
}): Promise<PublishContactResult> {
  const visitorAnswer = input.visitorAnswer.trim();
  const section = (input.section ?? FALLBACK_SECTION).trim() || FALLBACK_SECTION;
  const knowledgePatch = (input.knowledgePatch ?? "").trim();
  const skipKnowledge = input.skipKnowledge === true;

  if (!input.id || !visitorAnswer) {
    return {
      ok: false,
      error: "Send a visitorAnswer to publish.",
      status: 400,
    };
  }
  if (!skipKnowledge && !knowledgePatch) {
    return {
      ok: false,
      error:
        "Add a knowledge patch, or set skipKnowledge to email without updating memory.",
      status: 400,
    };
  }

  const configs = await loadConfigs();
  if (!configs.ok) {
    return { ok: false, error: configs.error, status: configs.status };
  }

  const listed = await getContactRequest(
    configs.supabase,
    configs.supabaseConfig.ownerId,
    input.id,
  );
  if (listed.error) {
    return { ok: false, error: "Could not load that contact request.", status: 500 };
  }

  const requestRow = listed.data;
  if (!requestRow) {
    return { ok: false, error: "Request not found.", status: 404 };
  }
  if (requestRow.status !== "open") {
    return { ok: false, error: "That request is already closed.", status: 409 };
  }

  if (!skipKnowledge) {
    const knowledgeResult = await getKnowledge(
      configs.supabase,
      configs.supabaseConfig.ownerId,
    );
    if (knowledgeResult.error || !knowledgeResult.data?.[0]) {
      return {
        ok: false,
        error: "Could not load knowledge to merge the patch.",
        status: 500,
      };
    }

    const current = knowledgeResult.data[0];
    const mergedBody = mergeKnowledgePatch(
      current.body,
      section,
      knowledgePatch,
    );

    const saved = await configs.supabase
      .from("knowledge")
      .update({
        body: mergedBody,
        updated_at: new Date().toISOString(),
      })
      .eq("id", current.id)
      .select("id, title, body, updated_at")
      .single();

    if (saved.error) {
      return {
        ok: false,
        error:
          "Could not save knowledge. Admin writes need SUPABASE_SERVICE_ROLE_KEY or a key that can update knowledge.",
        status: 500,
      };
    }
  }

  const reply = buildVisitorReplyEmail({
    question: requestRow.question,
    answer: visitorAnswer,
    siteUrl: configs.emailConfig.siteUrl,
  });

  const sent = await sendEmail(configs.emailConfig, {
    to: requestRow.visitor_email,
    subject: reply.subject,
    text: reply.text,
    html: reply.html,
  });

  if (!sent.ok) {
    return {
      ok: false,
      error: `Knowledge may have been updated, but the visitor email failed: ${sent.error}`,
      status: 502,
    };
  }

  const closed = await updateContactRequest(
    configs.supabase,
    configs.supabaseConfig.ownerId,
    input.id,
    "answered",
    visitorAnswer,
    skipKnowledge ? null : knowledgePatch,
  );

  await clearContactRequestDraft(
    configs.supabase,
    configs.supabaseConfig.ownerId,
    input.id,
  );

  if (closed.error || !closed.ok) {
    return {
      ok: true,
      warning:
        "Emailed the visitor and updated knowledge, but could not mark the request answered.",
    };
  }

  return { ok: true };
}

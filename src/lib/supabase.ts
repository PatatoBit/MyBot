import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { QuestionOutcome } from "./chat-analytics";
import type { SupabaseConfig } from "./env";

export type KnowledgeRow = {
  id: string;
  title: string;
  body: string;
  updated_at: string;
};

export type CachedAnswerRow = {
  answer: string;
  hits: number;
};

export function createServerClient(config: SupabaseConfig): SupabaseClient {
  return createClient(config.url, config.apiKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function getKnowledge(
  client: SupabaseClient,
  ownerId: string,
): Promise<{ data: KnowledgeRow[] | null; error: { message: string } | null }> {
  const result = await client.rpc("get_knowledge", { p_owner: ownerId });
  if (result.error) {
    return { data: null, error: { message: result.error.message } };
  }
  return { data: (result.data ?? []) as KnowledgeRow[], error: null };
}

export async function getCachedAnswer(
  client: SupabaseClient,
  ownerId: string,
  questionNormalized: string,
): Promise<{ data: CachedAnswerRow | null; error: { message: string } | null }> {
  const result = await client.rpc("get_cached_answer", {
    p_owner: ownerId,
    p_q: questionNormalized,
  });
  if (result.error) {
    return { data: null, error: { message: result.error.message } };
  }
  const rows = (result.data ?? []) as CachedAnswerRow[];
  return { data: rows[0] ?? null, error: null };
}

export async function putCachedAnswer(
  client: SupabaseClient,
  ownerId: string,
  questionNormalized: string,
  answer: string,
): Promise<{ error: { message: string } | null }> {
  const result = await client.rpc("put_cached_answer", {
    p_owner: ownerId,
    p_q: questionNormalized,
    p_answer: answer,
  });
  if (result.error) {
    return { error: { message: result.error.message } };
  }
  return { error: null };
}

export type ContactRequestStatus = "open" | "answered" | "dismissed";

export type ContactRequestRow = {
  id: string;
  question: string;
  visitor_email: string;
  status: ContactRequestStatus;
  visitor_answer: string | null;
  knowledge_patch: string | null;
  created_at: string;
  answered_at: string | null;
  telegram_chat_id: string | null;
  pending_visitor_answer: string | null;
  pending_section: string | null;
  pending_knowledge_patch: string | null;
  pending_private: boolean;
};

export async function insertContactRequest(
  client: SupabaseClient,
  ownerId: string,
  question: string,
  visitorEmail: string,
): Promise<{ data: string | null; error: { message: string } | null }> {
  const result = await client.rpc("insert_contact_request", {
    p_owner: ownerId,
    p_question: question,
    p_email: visitorEmail,
  });
  if (result.error) {
    return { data: null, error: { message: result.error.message } };
  }
  return { data: result.data as string, error: null };
}

export async function listContactRequests(
  client: SupabaseClient,
  ownerId: string,
  status?: ContactRequestStatus | null,
): Promise<{
  data: ContactRequestRow[] | null;
  error: { message: string } | null;
}> {
  const result = await client.rpc("list_contact_requests", {
    p_owner: ownerId,
    p_status: status ?? null,
  });
  if (result.error) {
    return { data: null, error: { message: result.error.message } };
  }
  return { data: (result.data ?? []) as ContactRequestRow[], error: null };
}

export async function updateContactRequest(
  client: SupabaseClient,
  ownerId: string,
  id: string,
  status: ContactRequestStatus,
  visitorAnswer?: string | null,
  knowledgePatch?: string | null,
): Promise<{ ok: boolean; error: { message: string } | null }> {
  const result = await client.rpc("update_contact_request", {
    p_owner: ownerId,
    p_id: id,
    p_status: status,
    p_visitor_answer: visitorAnswer ?? null,
    p_knowledge_patch: knowledgePatch ?? null,
  });
  if (result.error) {
    return { ok: false, error: { message: result.error.message } };
  }
  return { ok: Boolean(result.data), error: null };
}

export async function getContactRequest(
  client: SupabaseClient,
  ownerId: string,
  id: string,
): Promise<{
  data: ContactRequestRow | null;
  error: { message: string } | null;
}> {
  const result = await client.rpc("get_contact_request", {
    p_owner: ownerId,
    p_id: id,
  });
  if (result.error) {
    return { data: null, error: { message: result.error.message } };
  }
  const rows = (result.data ?? []) as ContactRequestRow[];
  return { data: rows[0] ?? null, error: null };
}

export async function setContactRequestDraft(
  client: SupabaseClient,
  ownerId: string,
  id: string,
  draft: {
    chatId: string;
    visitorAnswer: string;
    section: string;
    knowledgePatch: string;
    isPrivate: boolean;
  },
): Promise<{ ok: boolean; error: { message: string } | null }> {
  const result = await client.rpc("set_contact_request_draft", {
    p_owner: ownerId,
    p_id: id,
    p_chat_id: draft.chatId,
    p_visitor_answer: draft.visitorAnswer,
    p_section: draft.section,
    p_knowledge_patch: draft.knowledgePatch,
    p_private: draft.isPrivate,
  });
  if (result.error) {
    return { ok: false, error: { message: result.error.message } };
  }
  return { ok: Boolean(result.data), error: null };
}

export async function clearContactRequestDraft(
  client: SupabaseClient,
  ownerId: string,
  id: string,
): Promise<{ ok: boolean; error: { message: string } | null }> {
  const result = await client.rpc("clear_contact_request_draft", {
    p_owner: ownerId,
    p_id: id,
  });
  if (result.error) {
    return { ok: false, error: { message: result.error.message } };
  }
  return { ok: Boolean(result.data), error: null };
}

export type QuestionEventRow = {
  id: string;
  question: string;
  question_normalized: string;
  outcome: QuestionOutcome;
  has_history: boolean;
  created_at: string;
};

export async function insertQuestionEvent(
  client: SupabaseClient,
  ownerId: string,
  input: {
    question: string;
    questionNormalized: string;
    outcome: QuestionOutcome;
    hasHistory: boolean;
  },
): Promise<{ data: string | null; error: { message: string } | null }> {
  const result = await client.rpc("insert_question_event", {
    p_owner: ownerId,
    p_question: input.question,
    p_question_normalized: input.questionNormalized,
    p_outcome: input.outcome,
    p_has_history: input.hasHistory,
  });
  if (result.error) {
    return { data: null, error: { message: result.error.message } };
  }
  return { data: result.data as string, error: null };
}

export async function listQuestionEvents(
  client: SupabaseClient,
  ownerId: string,
  limit = 100,
): Promise<{
  data: QuestionEventRow[] | null;
  error: { message: string } | null;
}> {
  const result = await client.rpc("list_question_events", {
    p_owner: ownerId,
    p_limit: limit,
  });
  if (result.error) {
    return { data: null, error: { message: result.error.message } };
  }
  return { data: (result.data ?? []) as QuestionEventRow[], error: null };
}

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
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

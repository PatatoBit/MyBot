import type { ContactRequestRow } from "./supabase";

export function shortRequestId(id: string): string {
  return id.replace(/-/g, "").slice(0, 8);
}

export function findRequestByShortId(
  rows: ContactRequestRow[],
  shortId: string,
): ContactRequestRow | null {
  const needle = shortId.replace(/-/g, "").toLowerCase();
  if (needle.length < 6) return null;
  const matches = rows.filter((row) =>
    row.id.replace(/-/g, "").toLowerCase().startsWith(needle),
  );
  return matches.length === 1 ? matches[0] : null;
}

export function normalizeQuestion(question: string): string {
  return question
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[?.!,;:]+$/g, "")
    .trim();
}

export function isUnknownToken(text: string): boolean {
  return /^UNKNOWN\s*[.]?$/i.test(text.trim());
}

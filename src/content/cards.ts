export const cardIds = [
  "contacts",
  "ask-pat",
  "wayauto",
  "achievements",
  "age",
] as const;

export type CardId = (typeof cardIds)[number];

export function isCardId(value: string): value is CardId {
  return (cardIds as readonly string[]).includes(value);
}

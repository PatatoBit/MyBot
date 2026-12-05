import type { ComponentType } from "react";
import type { CardId } from "@/content/cards";
import { ContactCard } from "../ContactCard";
import { AchievementsCard } from "./AchievementsCard";
import { AgeCard } from "./AgeCard";
import { WayAutoCard } from "./WayAutoCard";

const cardRegistry: Record<CardId, ComponentType> = {
  contacts: ContactCard,
  wayauto: WayAutoCard,
  achievements: AchievementsCard,
  age: AgeCard,
};

export function MessageAttachment({ card }: { card?: CardId }) {
  if (!card) return null;

  const Card = cardRegistry[card];
  if (!Card) return null;

  return (
    <div className="rise-in" style={{ animationDelay: "40ms" }}>
      <Card />
    </div>
  );
}

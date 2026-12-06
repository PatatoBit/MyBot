import type { ComponentType } from "react";
import type { CardId } from "@/content/cards";
import { ContactCard } from "../ContactCard";
import { AchievementsCard } from "./AchievementsCard";
import { AgeCard } from "./AgeCard";
import { AskPatCard } from "./AskPatCard";
import { WayAutoCard } from "./WayAutoCard";

const cardRegistry: Partial<Record<CardId, ComponentType>> = {
  contacts: ContactCard,
  wayauto: WayAutoCard,
  achievements: AchievementsCard,
  age: AgeCard,
};

export function MessageAttachment({
  card,
  askQuestion,
}: {
  card?: CardId;
  askQuestion?: string;
}) {
  if (!card) return null;

  if (card === "ask-pat") {
    return (
      <div className="rise-in" style={{ animationDelay: "40ms" }}>
        <AskPatCard initialQuestion={askQuestion ?? ""} />
      </div>
    );
  }

  const Card = cardRegistry[card];
  if (!Card) return null;

  return (
    <div className="rise-in" style={{ animationDelay: "40ms" }}>
      <Card />
    </div>
  );
}

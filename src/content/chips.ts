import type { CardId } from "./cards";

export type SuggestionChip = {
  id: string;
  question: string;
  answer: string;
  card?: CardId;
};

// Pre-written answers from seed/about-pat.md only. Clicking a chip
// answers instantly with no model call and no API request.
export const suggestionChips: SuggestionChip[] = [
  {
    id: "who",
    question: "Who are you?",
    answer:
      "My full name is Chayapat Pakham. I'm a developer, artist, and student from Thailand. I started in game dev, spent time with Machine Learning and apps, and now focus on the web. I like making things that feel fun to use.",
  },
  {
    id: "wayauto",
    question: "What are you working on?",
    answer:
      "My main public project is WayAuto, an iPhone app that records every trip in the background so you can just drive. The tagline is \"Automatic Drive Tracker for iPhone.\" It's in beta on TestFlight at wayauto.app.",
    card: "wayauto",
  },
  {
    id: "achievements",
    question: "What have you achieved?",
    answer:
      "I won Apple's Swift Student Challenge in 2026 with AirEye and attended WWDC as one of two students from Thailand. I spoke about AirEye at Today at Apple at Icon Siam, reached the NSC 2026 finals with CrossWorld, was a NOAI national representative and Thailand's APOAI pick, completed POSN Computer Camp 1 and 2, scored 1460 on the SAT in November 2026, and got an IELTS Academic overall band 8 that same month.",
    card: "achievements",
  },
  {
    id: "study",
    question: "Where are you studying?",
    answer:
      "I'm studying at Patumwan Demonstration School for the last year. Heading into university soon.",
  },
];

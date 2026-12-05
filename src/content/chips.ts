export type SuggestionChip = {
  id: string;
  question: string;
  answer: string;
  showContact?: boolean;
};

// Pre-written answers from seed/about-pat.md only. Clicking a chip
// answers instantly with no model call and no API request.
export const suggestionChips: SuggestionChip[] = [
  {
    id: "who",
    question: "Who is Pat?",
    answer:
      "Pat's full name is Chayapat Pakham. He is a developer, artist, and student from Thailand. He started in game dev, spent time with Machine Learning and apps, and now focuses on the web. He likes making things that feel fun to use.",
  },
  {
    id: "wayauto",
    question: "What is WayAuto?",
    answer:
      "WayAuto is Pat's main public project: an iPhone app that records every trip in the background so you can just drive. The tagline is \"A driving log that keeps itself.\" It is in beta on TestFlight, and you can request an invite at wayauto.app. It started as a way for Pat to keep his girlfriend updated when he was on a drive, without having to remember to text.",
  },
  {
    id: "awards",
    question: "What has Pat won?",
    answer:
      "Pat won Apple's Swift Student Challenge in 2026 and attended WWDC as one of two students from Thailand. He also scored an IELTS Academic overall band 8 on the computer-delivered test in November 2026.",
  },
  {
    id: "study",
    question: "What is Pat studying?",
    answer:
      "Pat is a student from Thailand. He currently has two university applications in progress: SIIT Inter Portfolio 1, and the CEDT Portfolio at Chulalongkorn University for 2027 admission. I don't have more detail than that.",
  },
  {
    id: "contact",
    question: "How can I contact Pat?",
    answer:
      "You can reach Pat at pathonscript@gmail.com, or through his site at chayapat.me. He is also on GitHub as PatatoBit, on X as @patatobit, on LinkedIn at linkedin.com/in/patato, and on Ko-fi at ko-fi.com/patatobit. For WayAuto product questions, use pat@wayauto.app.",
    showContact: true,
  },
  {
    id: "other-work",
    question: "What else does he work on?",
    answer:
      "Besides WayAuto, Pat has public projects on GitHub including LightTouch, a site for long-distance pairs, and 3D Room, a three.js walkthrough of his room. He also helps people learn to code at Swift Coding Club Thailand in Bang Rak, and teaches at Leagues of Code TH in Bangkok. When he is not shipping sites, he paints, works in Blender, and reads about urban planning.",
  },
];

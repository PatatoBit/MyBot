export type Achievement = {
  title: string;
  detail: string;
  when?: string;
};

// Public items from LinkedIn + known awards. Newest first.
export const achievements: Achievement[] = [
  {
    title: "IELTS Academic",
    detail: "Overall band 8 on the computer-delivered test.",
    when: "Nov 2026",
  },
  {
    title: "SAT",
    detail: "Score 1460.",
    when: "Nov 2026",
  },
  {
    title: "NOAI / APOAI",
    detail:
      "National representative for the Thailand National Olympiad in Artificial Intelligence. Selected as Thailand's representative for APOAI.",
  },
  {
    title: "WWDC",
    detail: "Attended as one of two students from Thailand.",
    when: "2026",
  },
  {
    title: "Apple Swift Student Challenge",
    detail: "Winner with AirEye.",
    when: "2026",
  },
  {
    title: "Today at Apple",
    detail: "Spoke about AirEye at Apple Store Icon Siam.",
    when: "2026",
  },
  {
    title: "National Software Contest",
    detail: "Finalist with CrossWorld.",
    when: "2026",
  },
  {
    title: "POSN Computer",
    detail: "Completed สอวน. Computer Camp 1 and Camp 2.",
    when: "Sep 2025",
  },
];

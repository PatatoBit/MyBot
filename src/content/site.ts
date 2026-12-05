export const siteName = 'Chayapat "Pat" Pakham';

export const siteTagline =
  "A developer, artist, and student from Thailand who likes making things that feel fun to use.";

export const intro = {
  fullName: "Chayapat Pakham",
  location: "Thailand",
  timezone: "Asia/Bangkok",
  sender: "Chayapat Pakham",
  headline: "Hi, I'm Pat",
  bioBefore: "I'm a ",
  bioEmphasis: "developer",
  bioAfter:
    ", artist and student who likes making things that feel fun to use. Started in game dev, wandered through Machine Learning and apps, and landed on the web, where I've stayed",
  avatarSrc: "/avatar.jpg",
  avatarAlt: "Pat",
} as const;

/** Opening exchange shown as a normal chat thread. */
export const openingUserQuestion = "Who is Pat?";

export const openingAssistantText = `${intro.headline}

${intro.bioBefore}${intro.bioEmphasis}${intro.bioAfter}`;

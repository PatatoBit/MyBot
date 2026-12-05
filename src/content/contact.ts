export type ContactLink = {
  label: string;
  href: string;
};

// Links taken only from seed/about-pat.md. Do not invent additional accounts.
export const contactLinks: ContactLink[] = [
  { label: "Email", href: "mailto:pathonscript@gmail.com" },
  { label: "Github", href: "https://github.com/PatatoBit" },
  { label: "Twitter", href: "https://twitter.com/patatobit" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/patato/" },
  { label: "Buy me a Coffee", href: "https://ko-fi.com/patatobit" },
];

export const wayautoContact = {
  email: "pat@wayauto.app",
  site: "https://wayauto.app",
};

export const contactBlurb =
  "I don't have that in Pat's public notes. You can reach him with the links below.";

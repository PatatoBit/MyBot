export type ContactLink = {
  label: string;
  href: string;
};

// Links taken only from seed/about-pat.md. Do not invent additional accounts.
export const contactLinks: ContactLink[] = [
  { label: "Website", href: "https://chayapat.me" },
  { label: "Email", href: "mailto:pathonscript@gmail.com" },
  { label: "GitHub", href: "https://github.com/PatatoBit" },
  { label: "X", href: "https://twitter.com/patatobit" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/patato/" },
  { label: "Ko-fi", href: "https://ko-fi.com/patatobit" },
];

export const wayautoContact = {
  email: "pat@wayauto.app",
  site: "https://wayauto.app",
};

export const contactBlurb =
  "I don't have that in Pat's public notes. You can reach him with the links below.";

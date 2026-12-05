import { contactLinks, type ContactLink } from "@/content/contact";

const iconColor: Record<string, string> = {
  Email: "#f59e0b",
  Github: "currentColor",
  Twitter: "currentColor",
  LinkedIn: "#0a66c2",
  "Buy me a Coffee": "#ff5e5b",
};

function LinkIcon({ label }: { label: string }) {
  const common = "block size-[1.15em] shrink-0";
  const color = iconColor[label] ?? "currentColor";

  switch (label) {
    case "Email":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ color }}>
          <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.75" />
          <path d="m4 7 8 6 8-6" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
        </svg>
      );
    case "Github":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ color }}>
          <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1-1.4-1-1.4-.9-.6.1-.6.1-.6 1 0 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5a3.9 3.9 0 0 1 1-2.7 3.6 3.6 0 0 1 .1-2.7s.8-.3 2.8 1a9.4 9.4 0 0 1 5 0c2-1.3 2.8-1 2.8-1a3.6 3.6 0 0 1 .1 2.7 3.9 3.9 0 0 1 1 2.7c0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.8v2.6c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />
        </svg>
      );
    case "Twitter":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ color }}>
          <path d="M17.3 3H20l-6.3 7.2L21 21h-5.7l-4.5-5.9L5.7 21H3l6.8-7.8L3 3h5.8l4 5.4L17.3 3Zm-1 16.2h1.6L7.8 4.7H6.1l10.2 14.5Z" />
        </svg>
      );
    case "LinkedIn":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ color }}>
          <path d="M6.9 8.7H3.8V20h3.1V8.7ZM5.3 4A1.8 1.8 0 1 0 5.3 7.6 1.8 1.8 0 0 0 5.3 4ZM20.2 20h-3.1v-5.5c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9V20H10v-11h3v1.5c.4-.8 1.5-1.7 3.1-1.7 3.3 0 3.9 2.2 3.9 5V20Z" />
        </svg>
      );
    case "Buy me a Coffee":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ color }}>
          <path
            d="M5 8h11v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M8 4.5c.5.8.5 1.5 0 2.3M11 4.5c.5.8.5 1.5 0 2.3"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ color }}>
          <path
            d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

function ExternalArrow({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LinkCitations({
  links = contactLinks,
}: {
  links?: ContactLink[];
}) {
  return (
    <ul className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-0.5 sm:mt-3 sm:gap-x-2">
      {links.map((link) => {
        const external = !link.href.startsWith("mailto:");
        return (
          <li key={link.href} className="flex">
            <a
              href={link.href}
              target={external ? "_blank" : undefined}
              rel={external ? "noreferrer" : undefined}
              className="group inline-flex min-h-10 items-center gap-1.5 px-1.5 text-[14px] leading-none text-ink transition-[opacity,color] duration-150 ease-out hover:opacity-80 sm:min-h-9"
            >
              <LinkIcon label={link.label} />
              <span className="underline decoration-dotted decoration-[color:var(--link-underline)] underline-offset-[3px] transition-[text-decoration-color] duration-150 ease-out group-hover:decoration-ink">
                {link.label}
              </span>
              {external ? (
                <ExternalArrow className="block size-[0.85cap] shrink-0 text-ink-muted transition-colors duration-150 ease-out group-hover:text-ink" />
              ) : null}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

import { contactLinks, type ContactLink } from "@/content/contact";

const iconColor: Record<string, string> = {
  Email: "#f59e0b",
  Github: "currentColor",
  Twitter: "currentColor",
  LinkedIn: "#0a66c2",
  "Ko-fi": "#ff5e5b",
};

function LinkIcon({ label }: { label: string }) {
  const common = "size-3.5 shrink-0";
  const color = iconColor[label] ?? "#e5e7eb";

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
    case "Ko-fi":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ color }}>
          <path
            d="M4 7h12.5a3.5 3.5 0 0 1 0 7H16v1.5A4.5 4.5 0 0 1 11.5 20h-3A4.5 4.5 0 0 1 4 15.5V7Z"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M16 9.5h1.2A2.8 2.8 0 0 1 20 12.3v0A2.8 2.8 0 0 1 17.2 15H16"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M9.2 16.2c1.4-1.2 2.3-2.2 2.3-3.3A1.4 1.4 0 0 0 10 11.5c-.5 0-.9.2-1.2.6-.3-.4-.7-.6-1.2-.6a1.4 1.4 0 0 0-1.5 1.4c0 1.1.9 2.1 2.3 3.3Z"
            fill="currentColor"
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
    <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      {links.map((link) => {
        const external = !link.href.startsWith("mailto:");
        return (
          <li key={link.href}>
            <a
              href={link.href}
              target={external ? "_blank" : undefined}
              rel={external ? "noreferrer" : undefined}
              className="group inline-flex items-center gap-1.5 text-[14px] text-ink transition hover:opacity-80"
            >
              <LinkIcon label={link.label} />
              <span className="border-b border-dotted border-[color:var(--link-underline)] pb-px leading-none group-hover:border-ink">
                {link.label}
              </span>
              {external ? (
                <ExternalArrow className="size-3 text-ink-muted group-hover:text-ink" />
              ) : null}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

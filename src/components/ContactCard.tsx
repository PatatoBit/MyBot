import { contactLinks } from "@/content/contact";

export function ContactCard() {
  return (
    <div className="mt-3 rounded-2xl border border-rule bg-card p-4 shadow-[0_1px_0_rgba(28,25,20,0.04)]">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-soft">
        Contact Pat
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {contactLinks.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              target={link.href.startsWith("mailto:") ? undefined : "_blank"}
              rel={link.href.startsWith("mailto:") ? undefined : "noreferrer"}
              className="flex items-center justify-center rounded-full border border-rule bg-paper px-3 py-2 text-sm text-ink transition hover:border-accent hover:text-accent"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

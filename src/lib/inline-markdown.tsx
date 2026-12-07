import { type ReactNode } from "react";

export type InlineNode =
  | { type: "text"; value: string }
  | { type: "code"; value: string }
  | { type: "bold"; children: InlineNode[] }
  | { type: "italic"; children: InlineNode[] }
  | { type: "link"; href: string; children: InlineNode[] };

// Order matters: fenced code, then bold, then italic, then links.
const TOKEN_RE =
  /(`+)([\s\S]*?)\1|\*\*(.+?)\*\*|__(.+?)__|\*(.+?)\*|_(.+?)_|\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Only allow http(s) and mailto hrefs — rejects javascript:, data:, etc. */
export function isSafeHref(href: string): boolean {
  return /^(https?:\/\/|mailto:)/i.test(href.trim());
}

function pushText(nodes: InlineNode[], value: string) {
  if (!value) return;
  const last = nodes[nodes.length - 1];
  if (last?.type === "text") {
    last.value += value;
    return;
  }
  nodes.push({ type: "text", value });
}

/** Parse a flat string into inline markdown nodes. Nested markers are not expanded. */
export function parseInlineMarkdown(input: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;

  for (const match of input.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      pushText(nodes, input.slice(lastIndex, index));
    }

    if (match[1] !== undefined) {
      nodes.push({ type: "code", value: match[2] ?? "" });
    } else if (match[3] !== undefined) {
      nodes.push({ type: "bold", children: [{ type: "text", value: match[3] }] });
    } else if (match[4] !== undefined) {
      nodes.push({ type: "bold", children: [{ type: "text", value: match[4] }] });
    } else if (match[5] !== undefined) {
      nodes.push({
        type: "italic",
        children: [{ type: "text", value: match[5] }],
      });
    } else if (match[6] !== undefined) {
      nodes.push({
        type: "italic",
        children: [{ type: "text", value: match[6] }],
      });
    } else if (match[7] !== undefined && match[8] !== undefined) {
      const href = match[8].trim();
      if (isSafeHref(href)) {
        nodes.push({
          type: "link",
          href,
          children: [{ type: "text", value: match[7] }],
        });
      } else {
        pushText(nodes, match[0]);
      }
    }

    lastIndex = index + match[0].length;
  }

  if (lastIndex < input.length) {
    pushText(nodes, input.slice(lastIndex));
  }

  return nodes;
}

const linkClassName =
  "underline decoration-dotted decoration-[color:var(--link-underline)] underline-offset-[3px] transition-[text-decoration-color] duration-150 ease-out hover:decoration-ink";

function renderNodes(nodes: InlineNode[], keyPrefix: string): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}${index}`;
    switch (node.type) {
      case "text":
        return <span key={key}>{node.value}</span>;
      case "code":
        return (
          <code
            key={key}
            className="rounded-md bg-bg-hover px-1 py-0.5 font-mono text-[0.92em] text-ink"
          >
            {node.value}
          </code>
        );
      case "bold":
        return (
          <strong key={key} className="font-semibold text-ink">
            {renderNodes(node.children, `${key}.`)}
          </strong>
        );
      case "italic":
        return <em key={key}>{renderNodes(node.children, `${key}.`)}</em>;
      case "link": {
        const external = /^https?:\/\//i.test(node.href);
        return (
          <a
            key={key}
            href={node.href}
            className={linkClassName}
            {...(external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
          >
            {renderNodes(node.children, `${key}.`)}
          </a>
        );
      }
      default:
        return null;
    }
  });
}

/** Safe React render of inline markdown. Never interprets raw HTML. */
export function InlineMarkdown({ text }: { text: string }) {
  return <>{renderNodes(parseInlineMarkdown(text), "")}</>;
}

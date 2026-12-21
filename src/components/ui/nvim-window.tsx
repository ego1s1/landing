import ReactMarkdown, { type Components } from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { NVIM_FILLER_MIN_LINES } from "@/lib/constants";

// Vanilla nvim — minimal, no winbar, subtle highlights — scaled +15% with site
// Line mode: each source line renders as exactly one gutter row, so none of
// these carry vertical margins. Spacing between lines comes from blank
// source lines, the same way it does in an editor.
export const nvimMarkdownComponents: Components = {
  h1: ({ children }) => (
    <div className="text-[var(--th-text)] font-bold text-[15px] leading-6">{children}</div>
  ),
  h3: ({ children }) => (
    <div className="text-[var(--th-text)] font-bold text-[14px] leading-6">{children}</div>
  ),
  p: ({ children }) => (
    <div className="text-[var(--th-text-muted)] text-[14px] leading-6">{children}</div>
  ),
  strong: ({ children }) => (
    <strong className="text-[var(--th-text)] font-bold">{children}</strong>
  ),
  em: ({ children }) => (
    <em className="text-[var(--th-text-muted)] italic">{children}</em>
  ),
  a: ({ children, href }) => {
    const safeHref = href && /^(https?:\/\/|mailto:)/.test(href) ? href : undefined;
    if (!safeHref) return <span className="text-[var(--th-text)]">{children}</span>;
    return (
      <a
        href={safeHref}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[var(--th-text)] underline decoration-[var(--th-border-subtle)] underline-offset-2 hover:text-[var(--th-accent)]"
      >
        {children}
      </a>
    );
  },
  hr: () => <hr className="border-[var(--th-border-subtle)]/20 mt-[11px]" />,
  blockquote: ({ children }) => (
    <blockquote className="border-l border-[var(--th-border-subtle)] pl-3 text-[var(--th-text-dim)] italic text-[14px] leading-6">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="bg-[var(--th-surface)] text-[var(--th-text)] px-1 py-0.5 rounded text-[12px] border border-[var(--th-border-subtle)]/30">
      {children}
    </code>
  ),
  ul: ({ children }) => <ul className="list-disc list-inside marker:text-[var(--th-text-dim)]">{children}</ul>,
  li: ({ children }) => (
    <li className="text-[14px] leading-5 text-[var(--th-text-muted)]">{children}</li>
  ),
};

interface NvimWindowProps {
  content: string;
  fileName: string;
  cursorLine?: number;
}

export function NvimWindow({ content, fileName, cursorLine = 3 }: NvimWindowProps) {
  // One row per source line, number and text in the same flex row. A wrapped
  // line grows its own row downward, so numbers can never drift from the
  // text they label, at any width. Blank source lines are empty rows.
  const lines = content.split("\n");
  const fillerCount = Math.max(0, NVIM_FILLER_MIN_LINES - lines.length);

  return (
    <div className="bg-[var(--th-bg)] overflow-hidden">
      {/* Editor — vanilla, no winbar */}
      <div className="py-2.5 font-mono text-[14px] leading-6">
        {lines.map((line, i) => {
          const n = i + 1;
          const isCursor = n === cursorLine;
          const isBlank = line.trim() === "";
          return (
            <div key={n} className={`flex items-start ${isBlank ? "h-3" : ""}`}>
              <span
                aria-hidden
                className={`w-[26px] sm:w-[34px] shrink-0 select-none border-r border-[var(--th-border-subtle)]/20 pr-2 text-right text-[var(--th-text-dim)]/60 ${isBlank ? "text-[10px] leading-3" : "text-[12px] leading-6"} ${isCursor ? "text-[var(--th-text)] font-medium" : ""}`}
              >
                {n}
              </span>
              <div className="min-w-0 flex-1 px-3 sm:px-4">
                {isBlank ? (
                  <span className="block h-3" />
                ) : (
                  <ReactMarkdown rehypePlugins={[rehypeSanitize]} components={nvimMarkdownComponents}>
                    {line}
                  </ReactMarkdown>
                )}
              </div>
            </div>
          );
        })}
        {Array.from({ length: fillerCount }).map((_, i) => (
          <div key={`filler-${i}`} className="flex items-start" aria-hidden>
            <span className="w-[26px] sm:w-[34px] shrink-0 select-none border-r border-[var(--th-border-subtle)]/20 pr-2 text-right text-[12px] leading-6 text-[var(--th-border-subtle)]/20">
              ~
            </span>
            <span className="px-3 sm:px-4">{"\u00A0"}</span>
          </div>
        ))}
      </div>

      {/* Statusline — like hero */}
      <div className="bg-[var(--th-surface-alt)]/80 px-3.5 py-1.5 flex items-center justify-between text-[12px] text-[var(--th-text-dim)]">
        <div className="flex items-center gap-3">
          <span className="bg-[var(--th-accent)] text-[var(--th-bg)] px-1.5 font-bold">NORMAL</span>
          <span className="text-[var(--th-cyan)]">{fileName}</span>
          <span className="text-[var(--th-green)]">100%</span>
        </div>
        <div className="flex items-center gap-3">
          <span>
            ln {cursorLine}, col 1
          </span>
          <span className="text-[var(--th-yellow)]">:w</span>
        </div>
      </div>

      {/* Command line — vanilla, less themed */}
      <div className="bg-[var(--th-bg)] border-t border-[var(--th-border-subtle)]/10 px-2 py-1 flex items-center gap-1.5 text-[12px] font-mono text-[var(--th-text-dim)]">
        <span className="text-[var(--th-cyan)]">:</span>
        <span>e</span>
        <span className="text-[var(--th-text-dim)]">{fileName}</span>
      </div>
    </div>
  );
}

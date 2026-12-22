import { Cpu } from "lucide-react";
import { Card } from "@/components/ui/card";

const sections = [
  {
    title: "EMBEDDED / FIRMWARE",
    prompt: "ls ~/stack/embedded/",
    items: [
      { name: "Embedded C", icon: "", color: "#7dcfff", url: "https://en.cppreference.com/w/c" },
      { name: "Embedded C++", icon: "", color: "#7aa2f7", url: "https://en.cppreference.com/w/cpp" },
      { name: "ARM & MCUs", icon: "", color: "#e0af68", url: "https://www.arm.com/" },
      { name: "ARM Assembly", icon: "", color: "#ff9e64", url: "https://developer.arm.com/documentation/dui0473/m/overview-of-arm-assembly-language" },
      { name: "SPI / I2C / CAN", icon: "󰒋", color: "#9ece6a", url: "https://www.can-cia.org/" },
      { name: "RTOS & Linux", icon: "", color: "#ff9e64", url: "https://www.freertos.org/" },
    ],
  },
  {
    title: "LANGUAGES / CS",
    prompt: "cat ~/stack/lang.txt",
    items: [
      { name: "C++", icon: "", color: "#7aa2f7", url: "https://en.cppreference.com/w/" },
      { name: "Java", icon: "", color: "#f7768e", url: "https://www.java.com/" },
      { name: "Python", icon: "", color: "#e0af68", url: "https://www.python.org/" },
      { name: "TypeScript", icon: "", color: "#7dcfff", url: "https://www.typescriptlang.org/" },
      { name: "Data Structures", icon: "󰈮", color: "#a7c080", url: "https://en.wikipedia.org/wiki/Data_structure" },
      { name: "OOPs", icon: "", color: "#e0af68", url: "https://en.wikipedia.org/wiki/Object-oriented_programming" },
      { name: "JavaScript", icon: "", color: "#ff9e64", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript" },
      { name: "HTML/CSS", icon: "", color: "#bb9af7", url: "https://developer.mozilla.org/en-US/docs/Web" },
      { name: "Zig", icon: "", color: "#f7a41d", url: "https://ziglang.org/" },
      { name: "Rust", icon: "", color: "#dea584", url: "https://www.rust-lang.org/" },
    ],
  },
  {
    title: "BACKEND / DATA & AI",
    prompt: "ps aux | grep -i sql",
    items: [
      { name: "PostgreSQL", icon: "", color: "#7aa2f7", url: "https://www.postgresql.org/" },
      { name: "SQL", icon: "", color: "#7dcfff", url: "https://en.wikipedia.org/wiki/SQL" },
      { name: "Redis", icon: "", color: "#f7768e", url: "https://redis.io/" },
      { name: "Docker", icon: "", color: "#7dcfff", url: "https://www.docker.com/" },
      { name: "NLP", icon: "󰧑", color: "#bb9af7", url: "https://en.wikipedia.org/wiki/Natural_language_processing" },
      { name: "Git", icon: "", color: "#f7768e", url: "https://git-scm.com/" },
    ],
  },
  {
    title: "TOOLS / SYSTEMS",
    prompt: "which bash vim",
    items: [
      { name: "Vim / Neovim", icon: "", color: "#9ece6a", url: "https://www.vim.org/" },
      { name: "Linux Shell", icon: "", color: "#e0af68", url: "https://www.gnu.org/software/coreutils/" },
      { name: "Bash", icon: "", color: "#9ece6a", url: "https://www.gnu.org/software/bash/" },
      { name: "GDB & Debug", icon: "", color: "#bb9af7", url: "https://www.sourceware.org/gdb/" },
    ],
  },
];

export function TechStack() {
  const totalEntries = sections.reduce((a, s) => a + s.items.length, 0);
  return (
    <Card
      id="stack"
      title="ls -- STACK"
      shortTitle="STACK"
      nerdIcon="󰙲"
      icon={<Cpu className="size-4" />}
      contentClassName="!p-0 font-mono overflow-hidden bg-[var(--th-bg)]"
    >
      {/* header — single line, no clutter */}
      <div className="bg-[var(--th-surface)] border-b border-[var(--th-border-subtle)]/12 px-3 py-2 flex items-center justify-between">
        <span className="flex items-center gap-2 text-[0.6875rem] tracking-wide">
          <span className="bg-[var(--th-green)] text-[var(--th-bg)] px-1.5 py-1 font-bold leading-none">STACK</span>
          <span className="text-[var(--th-text-muted)] hidden sm:inline">ls -- {totalEntries} entries</span>
        </span>
        <span className="text-[0.6875rem] text-[var(--th-text-muted)] hidden sm:inline">hover • click → docs</span>
      </div>

      <div className="space-y-4 p-3 sm:p-4">
        {sections.map((section) => (
          <div key={section.title} className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[0.75rem] font-bold tracking-[0.14em] text-[var(--th-cyan)]/90">{section.title}</span>
              <span className="h-px flex-1 bg-[var(--th-border-subtle)]/15 hidden sm:block" />
              <span className="text-[0.6875rem] text-[var(--th-text-dim)] hidden sm:inline truncate">{section.prompt}</span>
            </div>

            {/* Flowing chips: uniform height at every width, no ragged grid rows */}
            <div className="flex flex-wrap gap-2">
              {section.items.map((item) => (
                <a
                  key={item.name}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.name}
                  title={`${item.name} → ${item.url}`}
                  className="group inline-flex items-center gap-2 rounded-[5px] border border-[var(--th-border-subtle)]/20 bg-[var(--th-surface)] px-2.5 py-2 transition-colors hover:border-[var(--th-cyan)]/40 hover:bg-[var(--th-surface-alt)]"
                >
                  <span className="inline-flex w-[1.3em] shrink-0 items-center justify-center text-[1.1875rem] leading-none" style={{ color: item.color }} aria-hidden>
                    {item.icon}
                  </span>
                  <span className="text-[0.8125rem] font-medium leading-none text-[var(--th-text)] group-hover:text-[var(--th-cyan)]">
                    {item.name}
                  </span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

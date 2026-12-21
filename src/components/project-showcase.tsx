"use client";

import { useState } from "react";
import { Github, FolderGit2, ChevronRight, ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SITE_CONFIG } from "@/lib/site";

interface Project {
  name: string;
  event: string;
  description: string;
  verbose: string[];
  tags: string[];
  url: string;
  githubUrl: string;
  icon: string;
  color: string;
  lang: string;
}

const projects: Project[] = [
  {
    name: "mori",
    event: "0.1.x released",
    description: "Comic reader for Android. Opens CBZ, CBR, CB7, and CBT files in place",
    verbose:
      [
        "Reads **CBZ, CBR, CB7, and CBT** comics from a folder you pick. Your files **never move or get copied**.",
        "Reader has **tap zones**, **volume key paging**, and **double tap zoom** anchored where you tapped.",
        "**Page spreads** for wide art, **bookmarks**, and per book progress, so you pick up where you stopped.",
        "Stats tab tracks **reading time**, **day streaks**, and your **most read titles**.",
        "**No account, no ads, no tracking**, and it works **fully offline**.",
      ],
    tags: ["android", "kotlin", "jetpackcompose", "material3", "comics", "offline"],
    url: `${SITE_CONFIG.github}/mori`,
    githubUrl: `${SITE_CONFIG.github}/mori`,
    icon: "▣",
    color: "#f7768e",
    lang: "Kotlin",
  },
  {
    name: "iridium",
    event: "0.1.0 alpha",
    description: "EPUB reader for Android that reads your books where they already are",
    verbose:
      [
        "Reads **EPUB** books **in place**. Grant a folder once through the Android storage picker, and it indexes covers, contents, and chapter text on your device.",
        "Paged reader with **tap zones**, **volume key paging**, a progress slider, and **text size and alignment controls**.",
        "**Five reading themes** set per book, from light and sepia to pitch black.",
        "Highlight in **six colors**, attach notes, and **search the full text** of every book you own.",
        "Progress, highlights, and bookmarks **stay on your phone**.",
      ],
    tags: ["android", "kotlin", "epub", "ereader", "jetpackcompose", "offline"],
    url: `${SITE_CONFIG.github}/iridium`,
    githubUrl: `${SITE_CONFIG.github}/iridium`,
    icon: "▤",
    color: "#ff9e64",
    lang: "Kotlin",
  },
  {
    name: "treez",
    event: "Personal project",
    description: "Prints a folder as a tree. Written in Zig, three source files",
    verbose:
      [
        "Prints a folder as a **tree**, like the Unix tree command, but smaller and written in **Zig**.",
        "Walks directories on its own and stops at a **depth you set**.",
        "Optional **colored output** for directories and files.",
        "Usage is **treez <path>**, plus an optional **y or n** color flag.",
        "Three source files: **main.zig**, **walk.zig**, and **color.zig**.",
      ],
    tags: ["zig", "cli", "terminal", "opensource"],
    url: `${SITE_CONFIG.github}/treez`,
    githubUrl: `${SITE_CONFIG.github}/treez`,
    icon: "⑂",
    color: "#9ece6a",
    lang: "Zig",
  },
  {
    name: "file-repo",
    event: "Kotak Life",
    description: "Document vault for Kotak Life, with access control and smart search",
    verbose:
      [
        "Built at **Kotak Life** for the **IT Apps** team.",
        "Every file sits behind **role based permissions** and **presigned upload links**.",
        "**Redis workers** index each file, so search matches **meaning**, not just words.",
        "Every view and download goes into an **audit log**.",
      ],
    tags: ["nextjs", "flask", "postgres", "redis", "pgvector", "rbac", "docker"],
    url: SITE_CONFIG.github,
    githubUrl: SITE_CONFIG.github,
    icon: "",
    color: "#7dcfff",
    lang: "TypeScript",
  },
  {
    name: "shell-assist",
    event: "Hacksagon '25 Winner",
    description: "Describe a command in plain English. It writes the command and checks it first",
    verbose:
      [
        "Takes a **plain English sentence** and turns it into a shell command with a **local Ollama model**.",
        "Nothing leaves your machine. It runs **fully offline**.",
        "Parses the command as an **AST** and **refuses anything unsafe**.",
        "Shows a **dry run** before anything executes.",
        "Won **IEEE Hacksagon 2025**.",
      ],
    tags: ["python", "ollama", "cli", "ai", "bash", "opensource"],
    url: `${SITE_CONFIG.github}/shell-assist`,
    githubUrl: `${SITE_CONFIG.github}/shell-assist`,
    icon: "",
    color: "#bb9af7",
    lang: "Python",
  },
  {
    name: "gate-entry",
    event: "SAIL · RDCIS",
    description: "Gate entry for SAIL plant employees. Tracks who is in and who is out",
    verbose:
      [
        "Tracks employees entering and leaving the **SAIL RDCIS plant**.",
        "Central database with **sign in and sign out flows** and reports for compliance checks.",
        "Auth layer is **ready for RFID**, so a card reader can replace manual entry later without changing the tracking side.",
      ],
    tags: ["typescript", "postgres", "auth", "rfid", "tracking"],
    url: "https://gate-entry-sigma.vercel.app/",
    githubUrl: `${SITE_CONFIG.github}/gate-entry`,
    icon: "",
    color: "#a7c080",
    lang: "TypeScript",
  },
  {
    name: "yatragpt",
    event: "Finova 2nd",
    description: "Travel planner that builds an itinerary around what you like",
    verbose:
      [
        "Built by a **team of four in 24 hours** at the **Finova** hackathon.",
        "You describe the trip you want, and it builds an itinerary around your interests.",
        "Recommendations come from **REST APIs**, kept simple so the planner stayed fast under demo pressure.",
        "Finished **second**.",
      ],
    tags: ["nextjs", "ai", "travel", "restapi", "hackathon"],
    url: "https://github.com/vee1e/finova",
    githubUrl: "https://github.com/vee1e/finova",
    icon: "",
    color: "#dbbc7f",
    lang: "Python",
  },
];

// Bullet text uses **bold** markers for the parts that matter.
function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") ? (
          <strong key={i} className="text-[var(--th-text)] font-semibold">
            {part.slice(2, -2)}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

function LangDot({ color }: { color: string }) {
  return <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: color }} />;
}

export function ProjectShowcase() {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <Card
      id="projects"
      title="ls -la ~/PROJECTS/"
      shortTitle="PROJECTS"
      nerdIcon="󰅩"
      icon={<FolderGit2 className="size-4" />}
      contentClassName="!p-0 font-mono overflow-hidden"
    >
      <div className="bg-[var(--th-bg)] overflow-hidden">
        <div className="flex items-center gap-2 bg-[var(--th-surface)] px-3 py-1.5 text-[10px] font-mono select-none">
          <span className="text-[var(--th-text-dim)]">total {projects.length}</span>
          <span className="hidden sm:inline text-[var(--th-border-subtle)]">·</span>
          <span className="hidden sm:inline text-[var(--th-text-dim)]">drwxr-xr-x</span>
          <span className="ml-auto text-[9px] text-[var(--th-text-dim)] hidden sm:inline">click ▸ to expand</span>
        </div>

        <div className="hidden md:flex items-center gap-3 px-3 py-1 bg-[var(--th-surface-alt)]/50 border-y border-[var(--th-border-subtle)]/20 text-[9px] font-bold tracking-widest text-[var(--th-text-dim)]">
          <span className="w-5 text-center">›</span>
          <span className="w-6 text-center">ICON</span>
          <span className="w-[120px]">NAME</span>
          <span className="w-[140px] hidden lg:block">EVENT</span>
          <span className="flex-1">DESCRIPTION</span>
          <span className="w-12 text-right hidden sm:block">LANG</span>
          <span className="w-8 text-center hidden sm:block">↗</span>
        </div>

        <div className="divide-y divide-[var(--th-border-subtle)]/15">
          {projects.map((project) => {
            const isExpanded = expanded === project.name;
            return (
              <div key={project.name} className={`group ${isExpanded ? "bg-[var(--th-surface-alt)]/15" : ""}`}>
                <div
                  className={`flex items-center gap-2 sm:gap-3 px-3 py-2.5 transition-colors ${isExpanded ? "bg-[var(--th-surface-alt)]/20" : "hover:bg-[var(--th-surface-alt)]/20"}`}
                >
                  {/* Clickable arrow, expands verbose */}
                  <button
                    type="button"
                    aria-label={isExpanded ? "Collapse" : "Expand"}
                    aria-expanded={isExpanded}
                    onClick={() => setExpanded(isExpanded ? null : project.name)}
                    className="size-6 sm:size-5 flex items-center justify-center rounded bg-[var(--th-surface)] border border-[var(--th-border-subtle)] text-[var(--th-cyan)] hover:text-[var(--th-text)] hover:border-[var(--th-accent)] hover:bg-[var(--th-surface-alt)] transition-colors shrink-0 cursor-pointer"
                  >
                    {isExpanded ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
                  </button>

                  <span
                    className="text-[15px] sm:text-lg shrink-0 w-6 text-center leading-none"
                    style={{ color: project.color }}
                    aria-hidden
                  >
                    {project.icon}
                  </span>

                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-3 sm:truncate"
                  >
                    <span className="font-bold text-[12px] sm:text-sm leading-none truncate" style={{ color: project.color }}>
                      {project.name}
                    </span>
                    <span className="inline-flex sm:hidden text-[9px] text-[var(--th-yellow)] bg-[var(--th-bg)] border border-[var(--th-border-subtle)]/50 px-1 py-0 rounded leading-none w-fit">
                      {project.event}
                    </span>
                    <span className="hidden sm:block truncate text-xs leading-5 text-[var(--th-text-muted)] group-hover:text-[var(--th-text)] flex-1">
                      {project.description}
                    </span>
                    <span className="sm:hidden text-[10px] leading-4 text-[var(--th-text-muted)] line-clamp-2">
                      {project.description}
                    </span>
                  </a>

                  <span className="hidden lg:inline-flex text-[9px] text-[var(--th-yellow)] bg-[var(--th-bg)] border border-[var(--th-border-subtle)]/40 px-1.5 py-0.5 rounded truncate max-w-[129px] shrink-0">
                    {project.event}
                  </span>

                  <span className="hidden sm:flex items-center gap-1 w-20 shrink-0 justify-end text-[10px] text-[var(--th-text-dim)]">
                    <LangDot color={project.color} />
                    <span className="truncate">{project.lang}</span>
                  </span>

                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View ${project.name} source`}
                    className="hidden sm:inline-flex size-7 items-center justify-center rounded bg-[var(--th-surface)] border border-[var(--th-border-subtle)] text-[var(--th-text-dim)] hover:text-[var(--th-cyan)] hover:border-[var(--th-accent)] hover:bg-[var(--th-surface-alt)] transition-colors shrink-0"
                  >
                    <Github className="size-3.5" />
                  </a>
                </div>

                {/* Verbose, expands inline */}
                {isExpanded && (
                  <div className="border-t border-[var(--th-border-subtle)]/15 bg-[var(--th-bg)]/50">
                    <div className="ml-8 sm:ml-[44px] border-l-2 border-[var(--th-cyan)]/20 pl-3 pr-3 py-2.5">
                      <ul className="space-y-1 text-[var(--th-text-muted)] text-xs leading-5 mb-2">
                        {project.verbose.map((line) => (
                          <li key={line} className="flex gap-1.5">
                            <span className="text-[var(--th-cyan)] shrink-0">▸</span>
                            <span><RichText text={line} /></span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap gap-x-2 gap-y-1 mb-2">
                        {project.tags.map((tag) => (
                          <span key={tag} className="text-[10px] text-[var(--th-cyan)]">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 bg-[var(--th-surface)] px-3 py-1.5 text-[10px] font-mono border-t border-[var(--th-border-subtle)]/20">
          <span className="text-[var(--th-green)]">✓</span>
          <span className="text-[var(--th-text-dim)]">{projects.length} projects</span>
          <span className="text-[var(--th-border-subtle)]">·</span>
          <span className="text-[var(--th-text-dim)] hidden sm:inline">press</span>
          <span className="bg-[var(--th-surface-alt)] border border-[var(--th-border-subtle)] px-1 py-0 rounded text-[9px] text-[var(--th-cyan)]">↵</span>
          <span className="text-[var(--th-text-dim)] hidden sm:inline">to open</span>
          <span className="ml-auto text-[var(--th-text-dim)] hidden md:inline"> main · telescope.nvim</span>
        </div>
      </div>
    </Card>
  );
}

"use client";

import { useState } from "react";
import { Github, FolderGit2, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SITE_CONFIG } from "@/lib/site";
import { cn } from "@/lib/utils";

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
    description: "Private comic reader. No account, no ads, no tracking, offline",
    verbose:
      [
        "**No account, no ads, no tracking**, and it works **fully offline**. Your files **never move or get copied**.",
        "Reads **CBZ, CBR, CB7, and CBT** comics from a folder you pick.",
        "Reader has **tap zones**, **volume key paging**, and **double tap zoom** anchored where you tapped.",
        "**Page spreads** for wide art, **bookmarks**, and per book progress, so you pick up where you stopped.",
        "Stats tab tracks **reading time**, **day streaks**, and your **most read titles**.",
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
    description: "Clean ad-free EPUB reader with dictionary and full-text search",
    verbose:
      [
        "**Clean Material 3 Expressive UI**, **no ads**, and **open source**. Your books and reading data stay on your device.",
        "Reads **EPUB** books **in place** through the Android storage picker, indexed on device.",
        "Paged reader with **tap zones**, **volume key paging**, a progress slider, and **text size and alignment controls**.",
        "**Five reading themes** set per book, from light and sepia to pitch black.",
        "**Built-in dictionary** and **full-text search inside every book** you own, not just titles.",
        "Highlight in **six colors** and attach notes that stay on your phone.",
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
    description: "Learning Zig by building a small tree command for your folders",
    verbose:
      [
        "A **fun way to learn Zig fundamentals**. Prints a folder as a **tree**, like the Unix tree command, but smaller.",
        "Walks directories on its own and stops at a **depth you set**.",
        "Optional **colored output** for directories and files.",
        "Usage is **treez <path>**, plus an optional **y or n** color flag.",
        "Three source files: **main.zig**, **walk.zig**, and **color.zig**.",
      ],
    tags: ["zig", "cli", "terminal", "opensource"],
    url: `${SITE_CONFIG.github}/treez`,
    githubUrl: `${SITE_CONFIG.github}/treez`,
    icon: "󰋠",
    color: "#9ece6a",
    lang: "Zig",
  },
  {
    name: "file-repo",
    event: "Kotak Life",
    description: "Built at Kotak Life during my internship for the IT Apps team",
    verbose:
      [
        "Built during my **internship at Kotak Life** for the **IT Apps** team, to enterprise standards.",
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
    description: "Built at Hacksagon '25 from forgetting flags. It won.",
    verbose:
      [
        "It started as frustration at **IEEE Hacksagon 2025**. I kept forgetting flags for rare commands, so I built this and it **won**.",
        "You describe the command in a **plain English sentence** and it writes a validated shell command with a **local Ollama model**.",
        "Nothing leaves your machine. It runs **fully offline**.",
        "Parses the command as an **AST** and **refuses anything unsafe**.",
        "Shows a **dry run** before anything executes.",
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
    description: "Plant entry records security staff can trust, fully tracked",
    verbose:
      [
        "Movement records **security staff can trust** for employees entering and leaving the **SAIL RDCIS plant**.",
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
    description: "Built by a team of four in 24 hours at Finova. Finished second.",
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
      <div className="bg-[var(--th-bg)]">
        <div className="divide-y divide-[var(--th-border-subtle)]/15">
          {projects.map((project) => {
            const isExpanded = expanded === project.name;
            return (
              <div key={project.name}>
                <div
                  className={`flex items-center gap-3 px-3 py-3 transition-colors ${
                    isExpanded ? "bg-[var(--th-surface-alt)]/20" : "hover:bg-[var(--th-surface-alt)]/20"
                  }`}
                >
                  <button
                    type="button"
                    aria-label={isExpanded ? "Collapse" : "Expand"}
                    aria-expanded={isExpanded}
                    onClick={() => setExpanded(isExpanded ? null : project.name)}
                    className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded border border-[var(--th-border-subtle)] bg-[var(--th-surface)] text-[var(--th-cyan)] transition-colors hover:border-[var(--th-accent)] hover:text-[var(--th-text)]"
                  >
                    <ChevronRight className={`size-3 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${isExpanded ? "rotate-90" : ""}`} />
                  </button>

                  <span
                    className="w-7 shrink-0 text-center text-[1.25rem] leading-none"
                    style={{ color: project.color }}
                    aria-hidden
                  >
                    {project.icon}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2">
                      <a
                        href={project.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate text-[1rem] font-bold"
                        style={{ color: project.color }}
                      >
                        {project.name}
                      </a>
                      <span className="shrink-0 rounded border border-[var(--th-border-subtle)]/40 bg-[var(--th-bg)] px-2 py-0.5 text-[0.625rem] text-[var(--th-yellow)]">
                        {project.event}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-sm leading-5 text-[var(--th-text-muted)] sm:line-clamp-1">{project.description}</p>
                  </div>

                  <span className="hidden shrink-0 items-center gap-1.5 text-[0.75rem] text-[var(--th-text-muted)] sm:flex">
                    <LangDot color={project.color} />
                    {project.lang}
                  </span>

                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View ${project.name} source`}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded border border-[var(--th-border-subtle)] bg-[var(--th-surface)] text-[var(--th-text-dim)] transition-colors hover:border-[var(--th-accent)] hover:text-[var(--th-cyan)]"
                  >
                    <Github className="size-4" />
                  </a>
                </div>

                <div
                  inert={!isExpanded || undefined}
                  aria-hidden={!isExpanded || undefined}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                    isExpanded ? "[grid-template-rows:1fr]" : "[grid-template-rows:0fr]",
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="border-t border-[var(--th-border-subtle)]/15 bg-[var(--th-bg)]/50">
                      <div className="ml-8 border-l-2 border-[var(--th-cyan)]/20 py-2.5 pr-3 pl-3 sm:ml-[44px]">
                        <ul className="mb-2 space-y-1.5 text-sm leading-6 text-[var(--th-text-muted)]">
                          {project.verbose.map((line) => (
                            <li key={line} className="flex gap-1.5">
                              <span className="shrink-0 text-[var(--th-cyan)]">▸</span>
                              <span>
                                <RichText text={line} />
                              </span>
                            </li>
                          ))}
                        </ul>
                        <div className="flex flex-wrap gap-x-2 gap-y-1">
                          {project.tags.map((tag) => (
                            <span key={tag} className="text-[0.75rem] font-semibold text-[var(--th-cyan)]">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 bg-[var(--th-surface)] px-3 py-2 text-[10px] font-mono border-t border-[var(--th-border-subtle)]/20">
          <span className="text-[var(--th-green)]">✓</span>
          <span className="text-[var(--th-text-muted)]">{projects.length} projects</span>
          <span className="text-[var(--th-border-subtle)]">·</span>
          <span className="text-[var(--th-text-muted)] hidden sm:inline">press</span>
          <span className="bg-[var(--th-surface-alt)] border border-[var(--th-border-subtle)] px-1 py-0 rounded text-[9px] text-[var(--th-cyan)]">↵</span>
          <span className="text-[var(--th-text-muted)] hidden sm:inline">to open</span>
          <span className="ml-auto text-[var(--th-text-muted)] hidden md:inline"> main · telescope.nvim</span>
        </div>
      </div>
    </Card>
  );
}

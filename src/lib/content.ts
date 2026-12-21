import { readFileSync } from "fs";
import { join } from "path";

// Markdown loaders for public/*.md, server-only (fs).
// Production reads are memoized for the life of the process. Development
// re-reads on every render so edits show up on refresh without a restart,
// matching how the sections call these per render.

const cache = new Map<string, string>();

function loadMarkdown(filename: string, fallback = ""): string {
  if (process.env.NODE_ENV === "production") {
    const hit = cache.get(filename);
    if (hit !== undefined) return hit;
  }
  let content: string;
  try {
    content = readFileSync(join(process.cwd(), "public", filename), "utf8").trim();
  } catch (err) {
    // Keep the warning so a missing public/*.md is visible in build logs.
    console.warn("[content] failed to load markdown", {
      file: filename,
      error: err instanceof Error ? err.message : String(err),
    });
    content = fallback;
  }
  if (process.env.NODE_ENV === "production") cache.set(filename, content);
  return content;
}

export function getAboutMe(): string {
  return loadMarkdown("about-me.md", "# hey, i'm priyanshu!\n\ncontent unavailable.");
}

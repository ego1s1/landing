import Container from "@/components/container";
import type { Metadata } from "next";
import { Hero } from "@/components/hero";
import type { WebPage, WithContext } from "schema-dts";
import { Info } from "lucide-react";
import { TechStack } from "@/components/tech-stack";
import { ProjectShowcase } from "@/components/project-showcase";
import { SteamWindowServer } from "@/components/steam-window-server";
import AboutMeSection from "@/components/about-me-section";
import WorkExperienceSection from "@/components/work-experience-section";
import { Card } from "@/components/ui/card";
import { WindowProvider } from "@/components/window-context";
import { LeftDock } from "@/components/left-dock";
import { ThemeProvider } from "@/components/theme-context";
import { ThemeSwitcher } from "@/components/theme-switcher";
import dynamic from "next/dynamic";

const BadAppleWindow = dynamic(
  () => import("@/components/bad-apple-window").then((m) => ({ default: m.BadAppleWindow })),
  { loading: () => <div className="min-h-[240px] w-full" aria-hidden /> },
);
import { SITE_CONFIG } from "@/lib/site";
import { Suspense } from "react";
import { GitHubContributionsServer } from "@/components/github-contributions-server";
import { GitHubContributionsSkeleton } from "@/components/github-contributions";
import { Wallpaper } from "@/components/wallpaper";

export const metadata: Metadata = {
  title: `Landing | ${SITE_CONFIG.title}`,
  description: SITE_CONFIG.description,
  openGraph: {
    title: `Landing | ${SITE_CONFIG.title}`,
    description: SITE_CONFIG.description,
  },
};

const jsonLd: WithContext<WebPage> = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: SITE_CONFIG.displayName,
  alternateName: "landing.",
  mainEntityOfPage: `${SITE_CONFIG.siteUrl}/`,
  description: SITE_CONFIG.description,
  url: `${SITE_CONFIG.siteUrl}/`,
  breadcrumb: {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Landing",
        item: `${SITE_CONFIG.siteUrl}/`,
      },
    ],
  },
};

export default function Home() {
  return (
    <ThemeProvider>
      <Wallpaper />
      <WindowProvider>
        <LeftDock />
          <Container>
          <section id="home" className="w-full scroll-mt-20 sm:scroll-mt-28">
            <Hero
              contributionsSlot={
                <Suspense fallback={<GitHubContributionsSkeleton />}>
                  <GitHubContributionsServer />
                </Suspense>
              }
            />
          </section>

          <section id="stack" className="w-full scroll-mt-20 sm:scroll-mt-28">
            <TechStack />
          </section>

          <section id="projects" className="w-full scroll-mt-20 sm:scroll-mt-28">
            <ProjectShowcase />
          </section>

          <section id="about" className="w-full scroll-mt-20 sm:scroll-mt-28">
            <AboutMeSection />
          </section>

          <section id="experience" className="w-full scroll-mt-20 sm:scroll-mt-28">
            <WorkExperienceSection />
          </section>

          <SteamWindowServer />

          <Card
            id="about-site"
            title="cat ABOUT_SITE.md"
            shortTitle="SITE"
            nerdIcon="󰋜"
            icon={<Info className="size-4" />}
            contentClassName="text-xs font-mono leading-relaxed space-y-3 text-[var(--th-text-muted)]"
          >
            <p>
              Crafted with{" "}
              <a
                href="https://nextjs.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--th-accent)] hover:text-[var(--th-cyan)] underline underline-offset-2"
              >
                Next.js 15
              </a>{" "}
              +{" "}
              <a
                href="https://react.dev"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--th-accent)] hover:text-[var(--th-cyan)] underline underline-offset-2"
              >
                React 19
              </a>{" "}
              (Turbopack) ·{" "}
              <a
                href="https://tailwindcss.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--th-accent)] hover:text-[var(--th-cyan)] underline underline-offset-2"
              >
                Tailwind CSS 4
              </a>{" "}
              ·{" "}
              <a
                href="https://ui.shadcn.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--th-accent)] hover:text-[var(--th-cyan)] underline underline-offset-2"
              >
                shadcn/ui
              </a>{" "}
              ·{" "}
              <a
                href="https://www.typescriptlang.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--th-accent)] hover:text-[var(--th-cyan)] underline underline-offset-2"
              >
                TypeScript
              </a>{" "}
              ·{" "}
              <a
                href="https://bun.sh"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--th-accent)] hover:text-[var(--th-cyan)] underline underline-offset-2"
              >
                Bun
              </a>{" "}
              +{" "}
              <a
                href="https://vercel.com/analytics"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--th-accent)] hover:text-[var(--th-cyan)] underline underline-offset-2"
              >
                Vercel Analytics
              </a>{" "}
              · deployed on Vercel, mirrored as a{" "}
              <a
                href="https://ego1s1.github.io"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--th-accent)] hover:text-[var(--th-cyan)] underline underline-offset-2"
              >
                static export on GitHub Pages
              </a>{" "}
              (rebuilt daily). Source on{" "}
              <a
                href={`${SITE_CONFIG.github}/landing`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--th-accent)] hover:text-[var(--th-cyan)] underline underline-offset-2"
              >
                GitHub
              </a>
              .
            </p>
            <p>
              Live data, cached in layers: Steam stats come from the Steam Web API (revalidated every 5 minutes,
              profile-page scrape as keyless fallback) with favourite screenshots frozen as local assets; the GitHub
              graph sits behind a 6-hour CDN/Data Cache and paints instantly from a localStorage snapshot, refreshing
              in the background.
            </p>
            <p className="text-[10px] text-[var(--th-text-dim)]">
              <span className="text-[var(--th-cyan)]">❯</span> bun run build · next-view-transitions · rehype-sanitize · zod · sharp
            </p>
          </Card>

          {/* Bad Apple — ASCII cinema, starts on unminimise (below colorscheme) */}
          <BadAppleWindow />

          <ThemeSwitcher />
        </Container>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </WindowProvider>
    </ThemeProvider>
  );
}

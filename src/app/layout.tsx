import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { ViewTransitions } from "next-view-transitions";
import { Analytics } from "@vercel/analytics/next";

import "./globals.css";
import "./fonts.css";
import { SITE_CONFIG } from "@/lib/site";
import { THEMES, DEFAULT_THEME_ID, DEFAULT_THEME } from "@/lib/themes";

// True only for the GitHub Pages static-export build (PAGES_STATIC=1 in CI,
// mirrored to NEXT_PUBLIC_STATIC_EXPORT via next.config `env`). The Vercel
// build never sets it, so cookie-first SSR below stays in effect there.
const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

export const metadata: Metadata = {
  title: {
    default: SITE_CONFIG.title,
    template: SITE_CONFIG.titleTemplate,
  },
  description: SITE_CONFIG.description,
  metadataBase: new URL(
    process.env.NODE_ENV === "production" ? SITE_CONFIG.siteUrl : SITE_CONFIG.siteUrlDev,
  ),
  openGraph: {
    title: {
      default: SITE_CONFIG.title,
      template: SITE_CONFIG.titleTemplate,
    },
    description: SITE_CONFIG.ogDescription,
    url: SITE_CONFIG.siteUrl,
    siteName: SITE_CONFIG.siteName,
    images: [
      {
        url: SITE_CONFIG.ogImage,
        width: 1536,
        height: 1024,
        alt: `${SITE_CONFIG.displayName} - Developer & Student Portfolio`,
      },
    ],
    type: "website",
    locale: SITE_CONFIG.locale,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.ogDescription,
    site: SITE_CONFIG.handle,
    creator: SITE_CONFIG.handle,
    images: [
      {
        url: SITE_CONFIG.twitterImage,
        width: 1536,
        height: 1024,
        alt: `${SITE_CONFIG.displayName} - Developer & Student Portfolio`,
      },
    ],
  },
  icons: {
    apple: "/apple-touch-icon.png",
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#1a1b26",
  initialScale: 1,
  width: "device-width",
};

const themeMap = Object.fromEntries(THEMES.map((t) => [t.id, { colors: t.colors, wallpaper: t.wallpaper, name: t.name }]));
const themeInitScript = `(function(){try{var k='${SITE_CONFIG.themeStorageKey}';var d='${DEFAULT_THEME_ID}';var m=document.cookie.match(/(?:^|; )${SITE_CONFIG.themeStorageKey}=([^;]*)/);var c=m?decodeURIComponent(m[1]):null;var s=localStorage.getItem(k);var i=c||s||d;var t=${JSON.stringify(themeMap)};var e=t[i]||t[d];if(e&&e.colors){var co=e.colors;var r=document.documentElement;r.dataset.theme=i;r.dataset.wallpaper=e.wallpaper||'';r.style.setProperty('--th-bg',co.background);r.style.setProperty('--th-surface',co.surface);r.style.setProperty('--th-surface-alt',co.surfaceAlt);r.style.setProperty('--th-border',co.border);r.style.setProperty('--th-border-subtle',co.borderSubtle);r.style.setProperty('--th-text',co.text);r.style.setProperty('--th-text-muted',co.textMuted);r.style.setProperty('--th-text-dim',co.textDim);r.style.setProperty('--th-accent',co.accent);r.style.setProperty('--th-cyan',co.accentCyan);r.style.setProperty('--th-purple',co.accentPurple);r.style.setProperty('--th-green',co.accentGreen);r.style.setProperty('--th-yellow',co.accentYellow);r.style.setProperty('--th-red',co.accentRed);r.style.setProperty('--th-dot',co.dotGrid);r.style.setProperty('--th-shadow',co.shadow);r.style.setProperty('--th-wallpaper',e.wallpaper?'url('+e.wallpaper+')':'none');var n=document.querySelector('[data-theme-name]');if(n&&e.name)n.textContent=e.name;if(c!==i&&s){document.cookie=k+'='+encodeURIComponent(s)+'; path=/; max-age=31536000; SameSite=Lax';}}}catch(e){}})();`;

interface ThemeCssProperties extends CSSProperties {
  "--th-bg": string;
  "--th-surface": string;
  "--th-surface-alt": string;
  "--th-border": string;
  "--th-border-subtle": string;
  "--th-text": string;
  "--th-text-muted": string;
  "--th-text-dim": string;
  "--th-accent": string;
  "--th-cyan": string;
  "--th-purple": string;
  "--th-green": string;
  "--th-yellow": string;
  "--th-red": string;
  "--th-dot": string;
  "--th-shadow": string;
  "--th-wallpaper": string;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Static export (GitHub Pages) has no request-time cookies: `cookies()` is
  // a dynamic API and would fail the export build. Default to the default
  // theme and let the inline init script above apply the saved theme
  // (cookie/localStorage) before first paint, exactly as it does on Vercel
  // for cookieless visits. `dynamic()` import keeps this branch lazy.
  // Vercel: cookie-first SSR — first paint is already the saved theme's
  // blank color, never Everforest unless no cookie.
  let theme = DEFAULT_THEME;
  if (!isStaticExport) {
    const { cookies } = await import("next/headers");
    const { findTheme } = await import("@/lib/themes");
    const cookieStore = await cookies();
    const raw = cookieStore.get(SITE_CONFIG.themeStorageKey)?.value;
    theme = findTheme(raw) ?? DEFAULT_THEME;
  }
  const themeId = theme.id;
  const htmlStyle: ThemeCssProperties = {
    "--th-bg": theme.colors.background,
    "--th-surface": theme.colors.surface,
    "--th-surface-alt": theme.colors.surfaceAlt,
    "--th-border": theme.colors.border,
    "--th-border-subtle": theme.colors.borderSubtle,
    "--th-text": theme.colors.text,
    "--th-text-muted": theme.colors.textMuted,
    "--th-text-dim": theme.colors.textDim,
    "--th-accent": theme.colors.accent,
    "--th-cyan": theme.colors.accentCyan,
    "--th-purple": theme.colors.accentPurple,
    "--th-green": theme.colors.accentGreen,
    "--th-yellow": theme.colors.accentYellow,
    "--th-red": theme.colors.accentRed,
    "--th-dot": theme.colors.dotGrid,
    "--th-shadow": theme.colors.shadow,
    "--th-wallpaper": theme.wallpaper ? `url(${theme.wallpaper})` : "none",
  };
  return (
    <ViewTransitions>
      <html
        lang="en"
        suppressHydrationWarning
        data-theme={themeId}
        data-wallpaper={theme.wallpaper || ""}
        style={htmlStyle}
        className="bg-[var(--th-bg)] text-[var(--th-text)]"
      >
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
          {/* Preload the site font so first paint uses Iosevka instead of
              flashing the fallback (Noto/monospace) then swapping. */}
          <link
            rel="preload"
            href="/fonts/IosevkaNerdFont-Regular.woff2"
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
          <link
            rel="preload"
            href="/fonts/IosevkaNerdFont-Bold.woff2"
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
          {theme.wallpaper && <link rel="preload" as="image" href={theme.wallpaper} fetchPriority="high" />}
        </head>
        <body
          className="antialiased bg-transparent text-[var(--th-text)] selection:bg-[var(--th-border-subtle)] selection:text-[var(--th-cyan)]"
        >
          <div className="relative z-10 min-h-screen bg-transparent">
            {children}
          </div>
          {!isStaticExport && <Analytics />}
        </body>
      </html>
    </ViewTransitions>
  );
}

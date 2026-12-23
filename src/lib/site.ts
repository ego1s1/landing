/**
 * Centralized site configuration
 * Single source of truth for easy modifications — change once, updates everywhere
 * All components, metadata, and backend logic should import from here
 */

export const SITE_CONFIG = {
  // Identity
  username: "ego1s1",
  displayName: "Priyanshu Sharma",
  shortName: "Priyanshu",
  handle: "@ego1s1",

  // Contact & Socials
  email: "priyanshusharma1803@outlook.com",
  github: "https://github.com/ego1s1",
  githubUsername: "ego1s1",
  linkedin: "https://www.linkedin.com/in/ego1s1",

  // Site / Domain — Vercel: ego1s1.vercel.app (no custom domain)
  siteUrl: "https://ego1s1.vercel.app",
  siteUrlDev: "http://127.0.0.1:3000",
  // GitHub Pages mirror of this hub (user site) and the app showcase sites
  siteUrlPages: "https://ego1s1.github.io",
  moriShowcase: "https://ego1s1.github.io/mori/",
  iridiumShowcase: "https://ego1s1.github.io/iridium/",

  // SEO / Metadata
  title: "ego1s1.",
  titleTemplate: "%s | ego1s1.",
  description: "Where it all begins.",
  ogDescription:
    "B.Tech student in Electronics and Communications Engineering at MIT Manipal. Winner of IEEE Hacksagon 2025. He builds embedded software and Android apps.",
  siteName: "Priyanshu Sharma - Portfolio",
  locale: "en_US",

  // Images
  avatar: "/avatar.jpeg",
  ogImage: "/og-image.png",
  twitterImage: "/twitter-image.png",

  // Theme
  themeStorageKey: "ego1s1-theme",
} as const;

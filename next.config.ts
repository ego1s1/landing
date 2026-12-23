import type { NextConfig } from "next";

// Static export for GitHub Pages (ego1s1.github.io at root, no basePath).
// Enabled only when PAGES_STATIC=1 (Pages CI) or NEXT_PUBLIC_STATIC_EXPORT=1;
// plain `next build` keeps the existing Vercel server behaviour untouched.
const isStaticExport =
  process.env.PAGES_STATIC === "1" || process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  // Client bundles can only see NEXT_PUBLIC_* vars; mirror the flag so
  // PAGES_STATIC=1 alone is enough for both server and client code.
  env: {
    NEXT_PUBLIC_STATIC_EXPORT: isStaticExport ? "1" : "0",
  },
  ...(isStaticExport ? ({ output: "export", trailingSlash: true } as const) : {}),
  // Verification builds point this at a separate directory so they never
  // delete or corrupt the .next cache of a running dev server.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  experimental: {
    reactCompiler: false,
    webpackMemoryOptimizations: true,
    serverSourceMaps: false,
    optimizePackageImports: ["framer-motion", "lucide-react"],
  },
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  // Optimize wallpaper delivery
  images: {
    ...(isStaticExport ? { unoptimized: true } : {}),
    formats: ["image/avif", "image/webp"],
  },
  // Custom headers are server-only: static export ignores `headers()` (and
  // Next warns about it), so only register them for the Vercel build.
  ...(isStaticExport
    ? {}
    : {
        async headers() {
          return [
            {
              source: "/wallpapers/:path*",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },
            {
              source: "/(.*)",
              headers: [
                {
                  key: "Content-Security-Policy",
                  value:
                    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com https://*.vercel-scripts.com; connect-src 'self' https://github-contributions-api.jogruber.de; img-src 'self' data: https://avatars.githubusercontent.com https://*.steamstatic.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-ancestors 'none'",
                },
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains; preload",
                },
                {
                  key: "X-Frame-Options",
                  value: "DENY",
                },
                {
                  key: "X-Content-Type-Options",
                  value: "nosniff",
                },
                {
                  key: "Referrer-Policy",
                  value: "strict-origin-when-cross-origin",
                },
                {
                  key: "Permissions-Policy",
                  value: "camera=(), microphone=(), geolocation=()",
                },
              ],
            },
          ];
        },
      }),
};

export default nextConfig;

import type { NextConfig } from "next";

const staticSite = process.env.STATIC_SITE === "1";
const basePath = staticSite ? (process.env.BASE_PATH ?? "") : "";

const target: NextConfig = staticSite
  ? {
      output: "export",
      trailingSlash: true,
      basePath,
      pageExtensions: ["static.tsx", "tsx", "ts"],
      typescript: { ignoreBuildErrors: true },
    }
  : {
      cacheComponents: true,
      partialPrefetching: true,
      pageExtensions: ["server.tsx", "server.ts", "tsx", "ts"],
      async headers() {
        return [
          {
            source: "/:path*",
            headers: [
              { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
              { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
            ],
          },
        ];
      },
    };

const nextConfig: NextConfig = {
  /* config options here */
  ...target,
  devIndicators: false,
  env: {
    NEXT_PUBLIC_STATIC_SITE: staticSite ? "1" : "",
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  turbopack: {
    resolveAlias: staticSite
      ? {
          "@/library": "./src/library/browser/index.ts",
          "@/library/views": "./src/library/browser/views.tsx",
        }
      : {},
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

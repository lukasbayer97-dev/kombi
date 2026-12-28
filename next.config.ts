import type { NextConfig } from "next";

const config: NextConfig = {
  headers: async () => [
    {
      // Lets the background removal use several processor cores.
      source: "/:path*",
      headers: [
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
      ],
    },
    {
      // Model files are named by content or version, so they never change.
      source: "/cutout/:file((?!resources\\.json).*)",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    },
    {
      source: "/samples/:file*",
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
    },
  ],
};

export default config;

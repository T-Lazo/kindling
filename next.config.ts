import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  devIndicators: false,
  // Vercel also serves the live site from longer addresses that ask for a Vercel login. Whoever owns the project
  // is signed in and never sees that, so move them to the public address before they copy a link to send.
  async redirects() {
    const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    if (process.env.VERCEL_ENV !== "production" || !host) return [];
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: ".+\\.vercel\\.app" }],
        missing: [{ type: "host", value: host }],
        destination: `https://${host}/:path*`,
        permanent: false,
      },
    ];
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Off on purpose: with Cache Components, Next.js keeps a page's state when you leave it
  // and shows that old state when you come back. Every Wipe page is a flow (baseline,
  // checkpoint, today's session, drills) that must start fresh on each visit.
  // Next.js 17 turns this on for everyone; before upgrading, reset each page's state on
  // navigation (see node_modules/next/dist/docs/app/guides/preserving-ui-state.md).
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

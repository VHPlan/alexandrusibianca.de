import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    qualities: [75, 90],
    formats: ["image/avif", "image/webp"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      { source: "/pentru-nasul-nostru", destination: "/pentru-nasul-nostru/index.html" },
      { source: "/secret", destination: "/secret/index.html" },
    ];
  },
  async redirects() {
    return [
      { source: "/nasii", destination: "/secret", permanent: true },
      { source: "/nasii/:path*", destination: "/secret", permanent: true },
      { source: "/un-drum-special", destination: "/pentru-nasul-nostru", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/secret/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/pentru-nasul-nostru/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;

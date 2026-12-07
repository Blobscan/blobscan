import type { NextConfig } from "next";
import withBundleAnalyzer from "@next/bundle-analyzer";
import { withSentryConfig } from "@sentry/nextjs/config";
import path from "path";

// Importing env files here to validate on build
import "./src/env";
import { printBanner } from "./banner";

printBanner();

type WebpackRule = {
  test: {
    test: (rag0: string) => unknown;
  };
};

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

/**
 * The new page of each old single chart page that has no page of the same
 * name. The other old pages keep their names.
 */
const OLD_STAT_PAGE_DESTINATIONS: Record<string, string> = {
  "total-blobs": "/stats/blobs",
  "total-blob-size": "/stats/blobs?metric=size",
  "total-blob-base-fees": "/stats/fees",
  "avg-blob-base-fee": "/stats/fees",
  "avg-blob-gas-price": "/stats/blob-gas-price",
};

const config: NextConfig = {
  reactStrictMode: true,
  output: process.env.NEXT_BUILD_OUTPUT as NextConfig["output"],
  async redirects() {
    return [
      // Some old single chart pages have new names. Keep their URLs for old
      // links and bookmarks. They come before the wildcard rule below, so
      // they go directly to the new page.
      ...Object.entries(OLD_STAT_PAGE_DESTINATIONS).flatMap(
        ([name, destination]) =>
          ["/stat", "/stats"].map((prefix) => ({
            source: `${prefix}/${name}`,
            destination,
            permanent: true,
          }))
      ),
      // The chart pages moved from /stat to /stats.
      {
        source: "/stat/:name",
        destination: "/stats/:name",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    /**
     * Redirect Grafana's metrics scrape requests from /metrics to the Next.js
     * standard endpoint at /api/metrics.
     */
    return [
      {
        source: "/metrics",
        destination: "/api/metrics",
      },
    ];
  },
  /** Enables hot reloading for local packages without a build step */
  transpilePackages: [
    "@blobscan/api",
    "@blobscan/auth",
    "@blobscan/db",
    "@blobscan/errors",
    "@blobscan/rollups",
    "@blobscan/tailwind-config",
    "echarts",
    "zrender",
  ],
  webpack(config) {
    // Grab the existing rule that handles SVG imports
    const fileLoaderRule = config.module.rules.find((rule: WebpackRule) =>
      rule.test?.test?.(".svg")
    );

    config.module.rules.push(
      // Reapply the existing rule, but only for svg imports ending in ?url
      {
        ...fileLoaderRule,
        test: /\.svg$/i,
        resourceQuery: /url/, // *.svg?url
      },
      // Convert all other *.svg imports to React components
      {
        test: /\.svg$/i,
        issuer: fileLoaderRule.issuer,
        resourceQuery: { not: [...fileLoaderRule.resourceQuery.not, /url/] }, // exclude if *.svg?url
        use: [
          {
            loader: "@svgr/webpack",
            options: {
              icon: true,
              typescript: true,
              ext: "tsx",
            },
          },
        ],
      }
    );

    // Modify the file loader rule to ignore *.svg, since we have it handled now.
    fileLoaderRule.exclude = /\.svg$/i;

    config.experiments = {
      asyncWebAssembly: true,
      layers: true,
    };

    return config;
  },

  typescript: { ignoreBuildErrors: !!process.env.CI },
  outputFileTracingRoot: path.join(__dirname, "../../"),
};

export default withSentryConfig(bundleAnalyzer(config), {
  // For all available options, see:
  // https://github.com/getsentry/sentry-webpack-plugin#options

  // Suppresses source map uploading logs during build
  silent: !process.env.CI,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
});

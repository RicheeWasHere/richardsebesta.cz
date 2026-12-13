import type { NextConfig } from "next";

const noStoreImageHeaders = [
  {
    key: "Cache-Control",
    value: "no-store, no-cache, must-revalidate, max-age=0",
  },
  { key: "CDN-Cache-Control", value: "no-store" },
  { key: "Cloudflare-CDN-Cache-Control", value: "no-store" },
  { key: "Pragma", value: "no-cache" },
  { key: "Expires", value: "0" },
  { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
];

const nativeWidgetIncludes = [
  "./public/fonts/**/*",
  "./node_modules/@napi-rs/canvas/**/*",
  "./node_modules/@napi-rs/canvas-linux-*/**/*",
  "./node_modules/sharp/**/*",
  "./node_modules/@img/**/*",
];

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["@napi-rs/canvas", "sharp", "gifenc"],
  outputFileTracingIncludes: {
    "/bio-widget.webp": nativeWidgetIncludes,
    "/bio-widget.gif": nativeWidgetIncludes,
  },
  async headers() {
    return [
      {
        // Allow this standalone widget to be embedded in an iframe from any origin.
        // Do not apply these headers to the rest of the site.
        source: "/bio-widget.html",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors *",
          },
        ],
      },
      {
        source: "/bio-widget.webp",
        headers: noStoreImageHeaders,
      },
      {
        source: "/bio-widget.gif",
        headers: noStoreImageHeaders,
      },
    ];
  },
};

export default nextConfig;

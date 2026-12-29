import type { MetadataRoute } from "next";

/** Lets a phone or laptop install Hibi like an app. The icons come from `pnpm icons`. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "Hibi 日々", short_name: "Hibi", description: "A private planner: days, habits and goals in one place.", lang: "en",
    start_url: "/", scope: "/", display: "standalone", background_color: "#a6d9f5", theme_color: "#8dbde6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

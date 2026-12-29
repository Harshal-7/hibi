import type { Metadata, Viewport } from "next";

import "@/scene/road.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Hibi 日々", template: "%s · Hibi" },
  description: "A private planner: days, habits and goals in one place.",
  applicationName: "Hibi",
  appleWebApp: { title: "Hibi", capable: true, statusBarStyle: "black-translucent" },
  // A private app: keep it out of search engines.
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#8dbde6" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/bricolage.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/geist.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  );
}

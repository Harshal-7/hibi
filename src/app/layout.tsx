import type { Metadata, Viewport } from "next";

import "@/scene/scene.css";
import "@/scene/skins.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Hibi 日々", template: "%s · Hibi" },
  description: "A private planner: days, habits and goals in one place.",
  applicationName: "Hibi",
  appleWebApp: { title: "Hibi", capable: true, statusBarStyle: "black-translucent" },
  // A private app: keep it out of search engines.
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

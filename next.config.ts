import type { NextConfig } from "next";

const config: NextConfig = {
  // Keeps builds small on disk; a full build takes seconds anyway.
  experimental: { turbopackFileSystemCacheForBuild: false },
  poweredByHeader: false,
  // Its badge would sit on top of the menu.
  devIndicators: false,
};
export default config;

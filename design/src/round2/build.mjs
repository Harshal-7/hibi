// Puts the round 2 pages into one file that opens without internet: ../../round2.html
//   node build.mjs [out.html]
// They stand on the app's own parts (src/components, src/styles, src/scene), so they look like the app of today.
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../../.."), out = resolve(process.argv[2] ?? `${here}/../../round2.html`);
// esbuild comes with tsx, one of the app's own packages.
const { build } = createRequire(realpathSync(`${root}/node_modules/tsx/package.json`))("esbuild");
const read = (path) => readFileSync(resolve(root, path), "utf8");

/** What only works on a server, or fetches a file, does nothing here. */
const STUBS = {
  "next/navigation": "export const usePathname = () => '/'; export const unstable_rethrow = () => {};",
  "@/lib/auth/actions": "export const signOut = async () => {};",
  "./letters": "export const preloadLetters = () => {};",
};
const stubs = { name: "stubs", setup(b) {
  b.onResolve({ filter: /.*/ }, ({ path }) => (path in STUBS ? { path, namespace: "stub" } : undefined));
  b.onLoad({ filter: /.*/, namespace: "stub" }, ({ path }) => ({ contents: STUBS[path] }));
} };
const js = await build({ entryPoints: [`${here}/index.tsx`], bundle: true, minify: true, write: false, format: "iife", target: "chrome120", jsx: "automatic", tsconfig: `${root}/tsconfig.json`, define: { "process.env.NODE_ENV": '"production"' }, legalComments: "none", plugins: [stubs], logLevel: "warning" });

const order = [...read("src/app/globals.css").matchAll(/@import "\.\.\/styles\/(.+?)"/g)].map((m) => `src/styles/${m[1]}`);
const css = ["src/scene/scene.css", "src/scene/skins.css", ...order].map(read).join("\n").replace(/url\(\/(fonts\/[\w.-]+)\)/g, (_, file) => `url(data:font/woff2;base64,${readFileSync(`${root}/public/${file}`).toString("base64")})`);
const own = ["parts", "work", "money", "settings", "review"].map((n) => `${here}/${n}.css`).filter(existsSync).map((p) => readFileSync(p, "utf8")).join("\n");
const small = await build({ stdin: { contents: `${css}\n${own}`, loader: "css" }, minify: true, write: false, target: "chrome120", logLevel: "error" });

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<title>Hibi: round 2 pages</title>
<style>${small.outputFiles[0].text.replaceAll("</style", "<\\/style")}</style>
</head>
<body><div id="page"></div>
<script>${js.outputFiles[0].text.replace(/<\/script/gi, "<\\/script").replaceAll("<!--", "<\\!--")}</script>
</body>
</html>
`;
writeFileSync(out, html);
console.log(`${out}: ${Math.round(html.length / 1024)} KB`);

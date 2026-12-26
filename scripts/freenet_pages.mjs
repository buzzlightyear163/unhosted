// Builds public/peer/coin.html and public/peer/site.html: the pages the publisher puts on Freenet.
// Freenet pages can't load anything from outside, so fonts, styles and the ring are written into the file.
// Also writes public/peer/server.txt, the text to paste when creating the server, with this project's addresses.
import { readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const font = (f) => readFileSync(new URL(`../node_modules/${f}`, import.meta.url)).toString("base64");
const css =
  `@font-face{font-family:Host;font-weight:300 800;font-display:swap;src:url(data:font/woff2;base64,${font("@fontsource-variable/host-grotesk/files/host-grotesk-latin-wght-normal.woff2")})}` +
  `@font-face{font-family:GMono;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${font("@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2")})}\n` +
  readFileSync("freenet/base.css", "utf8");
const ring = (await build({ entryPoints: ["src/ring/ring.ts"], bundle: true, minify: true, format: "iife", globalName: "RingLib", write: false, target: "es2020" })).outputFiles[0].text;
for (const f of ["coin", "site"]) {
  const h = readFileSync(`freenet/${f}.html`, "utf8").replace("/*CSS*/", () => css).replace("/*RING*/", () => ring);
  writeFileSync(`public/peer/${f}.html`, h);
}
const brand = (await build({ entryPoints: ["shared/brand.ts"], bundle: true, format: "esm", write: false })).outputFiles[0].text;
const { BRAND, FREENET } = await import(`data:text/javascript;base64,${Buffer.from(brand).toString("base64")}`);
const site = (process.env.SITE_URL || `https://${BRAND.domain}`).replace(/\/$/, "");
const gate = (process.env.GATEWAY_URL || FREENET.gateway).replace(/^https:\/\//, "").replace(/\/$/, "");
writeFileSync("public/peer/server.txt", readFileSync("public/peer/cloud-config.yaml", "utf8").replace("__SITE__", site).replace("__GATE__", gate));

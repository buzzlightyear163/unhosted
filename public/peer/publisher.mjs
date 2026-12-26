// UNHOSTED's publisher. Runs next to a Freenet node on an always-on server, and does four things:
//   1. reads the coins launched on the site (/api/coins) and publishes a small site for each one on Freenet
//   2. keeps them there: subscribes to each, and reads each back every couple of minutes
//   3. keeps the Freenet copy of unhosted itself up to date
//   4. is the gateway: opens our sites, and only ours, in any browser (Caddy puts TLS in front)
// It holds no wallet and no secret of the site. Its only keys are the Freenet signing keys it makes itself (/data).
// The server fetches this file from the site and restarts itself when it changes.

import { createServer, request } from "node:http";
import { execFile, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SITE = (process.env.SITE || "").replace(/\/$/, "");
const DATA = process.env.DATA || "/data";
const FDEV = process.env.FDEV || "fdev";
const NODE_PORT = Number(process.env.NODE_PORT || 7509);
const PORT = Number(process.env.PORT || 8080);
const MAX_PINS = Number(process.env.MAX_PINS || 120);
const REG = join(DATA, "registry.json");
const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

mkdirSync(join(DATA, "sites"), { recursive: true });
const reg = existsSync(REG) ? JSON.parse(readFileSync(REG, "utf8")) : { v: 1, site: null, coins: {} };
reg.peers = null; // read fresh from the node after every start
let blocked = new Set();
let door = SITE; // the site can move to another domain without touching the server
const log = (...a) => console.log(new Date().toISOString(), ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const save = () => {
  reg.at = Date.now();
  writeFileSync(REG + ".tmp", JSON.stringify(reg));
  renameSync(REG + ".tmp", REG);
};

// ── fdev ──
const fdev = (args, ms = 150_000) =>
  new Promise((ok, no) =>
    execFile(FDEV, ["--port", String(NODE_PORT), ...args], { timeout: ms, maxBuffer: 8e6 }, (e, out, err) => (e ? no(new Error((err || e.message).slice(-400))) : ok(out))),
  );

async function keyFor(name) {
  const find = async () => (await fdev(["website", "list"])).split("\n").map((l) => l.trim().split(/\s+/)).find((l) => l[0] === name)?.[1];
  let key = await find().catch(() => null);
  if (!key) {
    await fdev(["website", "init", name]);
    key = await find();
  }
  if (!B58.test(key || "")) throw new Error(`no key for ${name}`);
  return key;
}

// Our own node answers for a site it holds.
async function served(key) {
  try {
    const r = await fetch(`http://127.0.0.1:${NODE_PORT}/v1/contract/web/${key}/?__sandbox=1`, { headers: { "sec-fetch-dest": "iframe" }, signal: AbortSignal.timeout(20_000) });
    return r.ok && (await r.text()).includes("data-unhosted");
  } catch {
    return false;
  }
}

async function publish(name, dir, again) {
  const key = await keyFor(name);
  let error;
  try {
    await fdev(["website", again ? "update" : "publish", dir, "--key", name]);
  } catch (e) {
    error = e; // a slow network can time out on a publish that went through, so an unpublished site is checked before giving up
  }
  if (error && (again || !(await served(key)))) throw error;
  if (!(await served(key))) throw new Error("published, but our node does not serve it yet");
  return key;
}

// ── pages ──
const esc = (s) => String(s ?? "").replace(/[&<>"'`]/g, (c) => `&#${c.charCodeAt(0)};`);
const link = (u) => (/^https:\/\/[^\s"'<>]{3,300}$/.test(u || "") ? u : null);
let coinTpl = "";
let siteTpl = "";

function sniff(b) {
  if (b[0] === 0x89 && b[1] === 0x50) return "png";
  if (b[0] === 0xff && b[1] === 0xd8) return "jpg";
  if (b.subarray(0, 3).toString() === "GIF") return "gif";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "webp";
  return null;
}
async function image(url) {
  if (!link(url)) return null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!r.ok || Number(r.headers.get("content-length") || 0) > 3e6) return null;
    const b = Buffer.from(await r.arrayBuffer());
    const ext = b.length <= 3e6 ? sniff(b) : null;
    return ext ? { b, ext } : null;
  } catch {
    return null;
  }
}

function coinPage(c, img) {
  const a = (u, t) => (link(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>` : "");
  const v = {
    NAME: esc(c.name),
    SYMBOL: esc(c.symbol),
    DESCRIPTION: c.description ? `<p class="about">${esc(c.description)}</p>` : "",
    IMAGE: img ? `<img src="coin.${img.ext}" alt="">` : `<div class="noimg">${esc(c.symbol.slice(0, 2))}</div>`,
    MINT: esc(c.mint),
    LINKS: a(c.website, "Website") + a(c.twitter, "X") + a(c.telegram, "Telegram"),
    DATE: new Date(c.createdAt || Date.now()).toUTCString().slice(5, 22) + " UTC",
    DOOR: esc(door),
  };
  return coinTpl.replace(/\{\{([A-Z]+)\}\}/g, (m, k) => (k in v ? v[k] : m));
}

function write(name, files) {
  const dir = join(DATA, "sites", name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const [f, b] of Object.entries(files)) writeFileSync(join(dir, f), b);
  return dir;
}
const digest = (...a) => createHash("sha256").update(JSON.stringify(a)).digest("hex").slice(0, 16);

// ── coins ──
const busy = new Set();
const retry = new Map();
async function coin(c) {
  const had = reg.coins[c.mint];
  const h = digest(c.name, c.symbol, c.description, c.image, c.website, c.twitter, c.telegram);
  if (busy.has(c.mint) || (had && had.hash === h)) return;
  const t = retry.get(c.mint) || { n: 0, at: 0 };
  if (Date.now() < t.at) return;
  busy.add(c.mint);
  try {
    const img = await image(c.image);
    // Give a fresh image two minutes to appear before publishing without it.
    if (!img && !had && Date.now() - (c.createdAt || 0) < 120_000) return;
    const name = `c-${c.mint}`;
    const dir = write(name, { "index.html": coinPage(c, img), ...(img ? { [`coin.${img.ext}`]: img.b } : {}) });
    const key = await publish(name, dir, !!had);
    const now = Date.now();
    reg.coins[c.mint] = { key, hash: h, symbol: c.symbol, publishedAt: had?.publishedAt || now, checkedAt: now };
    retry.delete(c.mint);
    save();
    log("published", c.symbol, key);
  } catch (e) {
    t.n++;
    t.at = Date.now() + Math.min(600_000, 10_000 * 2 ** t.n);
    retry.set(c.mint, t);
    log("retrying", c.symbol, String(e.message || e));
  } finally {
    busy.delete(c.mint);
  }
}

// ── our own site ──
let siteAt = 0;
async function ownSite(coins) {
  const list = coins
    .filter((c) => reg.coins[c.mint])
    .slice(0, 200)
    .map((c) => ({ s: c.symbol, n: c.name, m: c.mint, k: reg.coins[c.mint].key, t: reg.coins[c.mint].publishedAt }));
  const h = digest(siteTpl, door, list);
  if (!siteTpl || busy.has("site") || reg.site?.hash === h || Date.now() - siteAt < 300_000) return;
  busy.add("site");
  siteAt = Date.now();
  try {
    const data = JSON.stringify({ at: Date.now(), door, coins: list }).replace(/</g, "\\u003c");
    const dir = write("site", { "index.html": siteTpl.replace("/*DATA*/null", () => data) });
    const key = await publish("unhosted", dir, !!reg.site);
    reg.site = { key, hash: h, publishedAt: reg.site?.publishedAt || Date.now(), checkedAt: Date.now() };
    save();
    log("own site", key);
  } catch (e) {
    log("own site failed", String(e.message || e));
  } finally {
    busy.delete("site");
  }
}

// ── keep them there ──
const pins = new Map();
function pin() {
  const live = Object.entries(reg.coins).filter(([m]) => !blocked.has(m));
  const want = [reg.site?.key, ...live.sort((a, b) => b[1].publishedAt - a[1].publishedAt).map(([, v]) => v.key)].filter(Boolean).slice(0, MAX_PINS);
  for (const [k, p] of pins) if (!want.includes(k)) p.kill();
  for (const k of want) {
    if (pins.has(k)) continue;
    const p = spawn(FDEV, ["--port", String(NODE_PORT), "execute", "subscribe", k, "-o", "/dev/null"], { stdio: "ignore" });
    pins.set(k, p);
    const gone = () => pins.get(k) === p && pins.delete(k);
    p.on("exit", gone);
    p.on("error", gone);
  }
}
async function check() {
  for (const v of [reg.site, ...Object.entries(reg.coins).filter(([m]) => !blocked.has(m)).map(([, v]) => v)]) {
    if (!v) continue;
    if (await served(v.key)) v.checkedAt = Date.now();
    await sleep(60);
  }
  save();
}
async function peers() {
  try {
    const out = (await fdev(["query"], 20_000)).split("Connected Peers")[1]?.split("===").slice(1, 2)[0] || "";
    reg.peers = out.split("\n").filter((l) => l.startsWith("|") && !l.includes("Identifier")).length;
  } catch {
    reg.peers = null;
  }
  save();
}

// ── gateway ──
const ours = () => new Set([reg.site?.key, ...Object.entries(reg.coins).filter(([m]) => !blocked.has(m)).map(([, v]) => v.key)]);
createServer((req, res) => {
  const end = (code, body, type = "text/plain") => {
    res.writeHead(code, { "content-type": type, "cache-control": "no-store", "access-control-allow-origin": "*" });
    res.end(body);
  };
  if (req.method !== "GET" && req.method !== "HEAD") return end(405, "GET only");
  const path = req.url.split("?")[0];
  if (path === "/registry.json") {
    const coins = Object.fromEntries(Object.entries(reg.coins).filter(([m]) => !blocked.has(m)));
    return end(200, JSON.stringify({ ...reg, coins }), "application/json");
  }
  if (path === "/") {
    res.writeHead(302, { location: reg.site ? `/v1/contract/web/${reg.site.key}/` : SITE });
    return res.end();
  }
  const key = /^\/v1\/contract\/web\/([1-9A-HJ-NP-Za-km-z]{32,44})(\/|$)/.exec(path)?.[1];
  if (!key || !ours().has(key) || path.includes("..")) return end(404, "This gateway only opens sites published by UNHOSTED. Run your own Freenet peer to open any site: https://freenet.org/quickstart/");
  const headers = { ...req.headers };
  delete headers.cookie;
  delete headers.authorization;
  const up = request({ host: "127.0.0.1", port: NODE_PORT, path: req.url, method: req.method, headers, timeout: 30_000 }, (r) => {
    const h = { ...r.headers };
    delete h["set-cookie"];
    delete h.authorization;
    res.writeHead(r.statusCode, h);
    r.pipe(res);
  });
  up.on("timeout", () => up.destroy());
  up.on("error", () => (res.headersSent ? res.end() : end(502, "Our Freenet peer is restarting. Try again in a minute.")));
  res.on("close", () => up.destroy());
  req.pipe(up);
}).listen(PORT, "127.0.0.1", () => log("gateway on", PORT));

// ── main ──
const get = async (p) => {
  const r = await fetch(SITE + p, { signal: AbortSignal.timeout(25_000) });
  if (!r.ok) throw new Error(`${p} ${r.status}`);
  return r.text();
};
const self = readFileSync(new URL(import.meta.url), "utf8");
async function refresh() {
  const [me, a, b] = await Promise.all([get("/peer/publisher.mjs"), get("/peer/coin.html"), get("/peer/site.html")]);
  if (a.includes("{{MINT}}")) coinTpl = a;
  if (b.includes("/*DATA*/null")) siteTpl = b;
  if (me !== self && me.startsWith("// UNHOSTED's publisher") && !process.env.NO_SELF_UPDATE) {
    log("new version, restarting");
    for (const p of pins.values()) p.kill();
    process.exit(0);
  }
}
const every = async (ms, fn) => {
  for (;;) {
    try {
      await fn();
    } catch (e) {
      log(fn.name, String(e.message || e));
    }
    await sleep(ms);
  }
};
while (!coinTpl) {
  await refresh().catch((e) => log("waiting for the site", String(e.message || e)));
  if (!coinTpl) await sleep(5000);
}
every(300_000, refresh);
every(60_000, peers);
every(20_000, async function keep() { pin(); });
every(120_000, check);
every(6_000, async function poll() {
  const b = JSON.parse(await get("/api/coins"));
  blocked = new Set(b.blocked || []);
  door = link(b.door) || SITE;
  const coins = (b.coins || []).filter((c) => B58.test(c.mint) && c.symbol && c.name && !blocked.has(c.mint));
  // oldest first, three at a time
  const todo = [...coins].reverse();
  await Promise.all([0, 1, 2].map(async (n) => { for (let i = n; i < todo.length; i += 3) await coin(todo[i]); }));
  await ownSite(coins);
});

import { FREENET } from "../../shared/brand";
import { cached } from "./store";

// What our Freenet peer has published. The peer writes the registry, the site only reads it, so no secret is shared.
type Entry = { key: string; publishedAt: number; checkedAt: number };
export type Registry = { at: number; peers: number | null; site: Entry | null; coins: Record<string, Entry> };

export const GATEWAY = (process.env.GATEWAY_URL || FREENET.gateway).replace(/\/$/, "");
const KEY = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const entry = (e: any): Entry | null => (e && KEY.test(e.key) ? { key: e.key, publishedAt: Number(e.publishedAt) || 0, checkedAt: Number(e.checkedAt) || 0 } : null);

let last: Registry | null = null;
export async function registry(): Promise<Registry | null> {
  return cached("freenet", 6_000, async () => {
    try {
      const r = await fetch(`${GATEWAY}/registry.json`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
      if (!r.ok) return last;
      const j: any = await r.json();
      const coins: Record<string, Entry> = {};
      for (const [m, e] of Object.entries(j.coins || {})) {
        const v = entry(e);
        if (v) coins[m] = v;
      }
      last = { at: Number(j.at) || 0, peers: Number.isFinite(j.peers) ? j.peers : null, site: entry(j.site), coins };
      return last;
    } catch {
      return last; // the peer is restarting: keep the addresses, they don't change
    }
  });
}

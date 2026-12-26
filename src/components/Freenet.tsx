import { useNow, useCopy } from "../lib/hooks";
import { useSite } from "../lib/site";
import { ago, short } from "../lib/format";
import { FREENET } from "../../shared/brand";
import type { Coin, FreenetSite } from "../lib/api";
import { Avatar, Mc } from "./Bits";
import { Link } from "react-router-dom";

export const freenetPath = (key: string) => `/v1/contract/web/${key}/`;
export function useDoors(key?: string | null) {
  const { config } = useSite();
  const gateway = config?.freenet?.gateway ?? FREENET.gateway;
  return key ? { local: FREENET.localNode + freenetPath(key), gate: gateway + freenetPath(key) } : null;
}

export function Address({ site, waiting = "Publishing to Freenet…", full = false }: { site: FreenetSite | null; waiting?: string; full?: boolean }) {
  const { copied, copy } = useCopy();
  return (
    <div className="addr mono">
      <span className={site ? (full ? "full" : "") : "dim"}>{site ? (full ? site.key : short(site.key, 9)) : waiting}</span>
      {site && (
        <button onClick={() => copy(site.key)} aria-label="Copy the Freenet address">
          {copied === site.key ? "Copied" : "Copy"}
        </button>
      )}
    </div>
  );
}

export function Checked({ site }: { site: FreenetSite | null }) {
  useNow(20_000);
  if (!site) return <span className="chk-l">Waiting for our peer</span>;
  const stale = Date.now() - site.checkedAt > 20 * 60_000;
  return (
    <span className="chk-l">
      <i className={stale ? "" : "on"} />
      {stale ? `Last checked ${ago(site.checkedAt)} ago` : `On Freenet · checked ${ago(site.checkedAt)} ago`}
    </span>
  );
}

export function Doors({ site }: { site: FreenetSite | null }) {
  const d = useDoors(site?.key);
  if (!d)
    return (
      <div className="doors">
        <span>Open on Freenet</span>
        <span>Open via gateway</span>
      </div>
    );
  return (
    <div className="doors">
      <a href={d.local} target="_blank" rel="noreferrer" title="Needs a Freenet peer running on your computer">
        Open on Freenet
      </a>
      <a href={d.gate} target="_blank" rel="noreferrer" title="Opens in any browser">
        Open via gateway
      </a>
    </div>
  );
}

// A coin as a small network packet.
export function Packet({ c }: { c: Coin }) {
  return (
    <article className="pkt">
      <Link to={`/c/${c.mint}`} className="pkt-h">
        <Avatar coin={c} size={56} />
        <div>
          <strong>${c.symbol || "…"}</strong>
          <small>{c.name || "Unnamed"}</small>
        </div>
        <div className="pkt-mc mono">
          <Mc solValue={c.mcSol} usdValue={c.mcUsd} />
          <small>{c.status === "curve" ? "mcap" : "graduated"}</small>
        </div>
      </Link>
      <Address site={c.freenet} />
      <div className="pkt-s">
        <Checked site={c.freenet} />
        <span className="mono dim">{ago(c.createdAt)} old</span>
      </div>
      <Doors site={c.freenet} />
    </article>
  );
}

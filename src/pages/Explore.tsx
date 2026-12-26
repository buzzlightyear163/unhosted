import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Pill } from "../components/Bits";
import { Packet } from "../components/Freenet";
import { usePoll } from "../lib/hooks";
import type { Board, Coin } from "../lib/api";
import { COPY } from "../brand/copy";

type StatusF = "all" | "curve" | "graduated";
type SortF = "new" | "mc" | "close";

export function ScanPill({ coin }: { coin: Coin }) {
  return coin.scan ? <Pill tone="dim">Scanned</Pill> : null;
}

export default function Explore() {
  const { data, error } = usePoll<Board>("/api/coins", 12_000);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusF>("all");
  const [sort, setSort] = useState<SortF>("new");

  const coins = useMemo(() => {
    let list = data?.coins ?? [];
    const raw = q.trim();
    const t = raw.toLowerCase().replace(/^\$/, "");
    if (t) list = list.filter((c) => c.symbol.toLowerCase().includes(t) || c.name.toLowerCase().includes(t) || c.mint === raw || c.freenet?.key === raw);
    if (status === "curve") list = list.filter((c) => c.status === "curve");
    if (status === "graduated") list = list.filter((c) => c.status !== "curve");
    const mcOf = (c: Coin) => c.mcUsd ?? (c.mcSol ?? 0) * 100;
    if (sort === "mc") list = [...list].sort((a, b) => mcOf(b) - mcOf(a));
    if (sort === "close") list = [...list].filter((c) => c.status === "curve").sort((a, b) => b.fill - a.fill);
    return list;
  }, [data, q, status, sort]);

  const st = data?.stats;
  return (
    <main className="page">
      <div className="wrap">
        <div className="page-head">
          <h1 className="h-page">{COPY.explore.title}</h1>
          <p className="lead">{COPY.explore.lead}</p>
        </div>
        <dl className="stat mono ex-stat">
          <div>
            <dt>LAUNCHED:</dt>
            <dd>{st?.launched ?? "–"}</dd>
          </div>
          <div>
            <dt>ON FREENET:</dt>
            <dd className="hl">{st?.onFreenet ?? "–"}</dd>
          </div>
          <div>
            <dt>GRADUATED:</dt>
            <dd>{st?.graduated ?? "–"}</dd>
          </div>
        </dl>
        <div className="ex-bar">
          <div className="search">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" fill="none" />
              <path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, ticker, CA or Freenet address" aria-label="Search coins" />
          </div>
          <div className="chips">
            {(["all", "curve", "graduated"] as StatusF[]).map((s) => (
              <button key={s} aria-pressed={status === s} className={`chip${status === s ? " on" : ""}`} onClick={() => setStatus(s)}>
                {s === "all" ? "All" : s === "curve" ? "On the curve" : "Graduated"}
              </button>
            ))}
          </div>
          <div className="chips">
            {(["new", "mc", "close"] as SortF[]).map((s) => (
              <button key={s} aria-pressed={sort === s} className={`chip${sort === s ? " on" : ""}`} onClick={() => setSort(s)}>
                {s === "new" ? "Newest" : s === "mc" ? "Market cap" : "Closest to graduating"}
              </button>
            ))}
          </div>
        </div>
        {!data && <div className="empty">{error ? "Could not load coins right now. Retrying." : "Reading the chain…"}</div>}
        {data && coins.length === 0 && (
          <div className="empty">{data.coins.length === 0 ? <Link to="/launch">No launches yet. Launch the first one</Link> : "Nothing matches."}</div>
        )}
        <div className="pkts">
          {coins.map((c) => (
            <Packet key={c.mint} c={c} />
          ))}
        </div>
      </div>
    </main>
  );
}

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, TokenPill } from "../components/Bits";
import { Address, Checked, Doors, Packet } from "../components/Freenet";
import { useShared } from "../lib/hooks";
import { useSite } from "../lib/site";
import { SHOT } from "../lib/preview";
import { short } from "../lib/format";
import { createRing, type Ring } from "../ring/ring";
import { FREENET } from "../../shared/brand";
import type { Board, Coin } from "../lib/api";

export default function Home() {
  return (
    <main className="home">
      <Hero />
      <Now />
      <News />
      <Steps />
      <Compare />
      <OwnSite />
    </main>
  );
}

export function NewsLink() {
  return (
    <a className="newsline" href={FREENET.news} target="_blank" rel="noreferrer">
      <b>Freenet 1.0 shipped on Christmas Day</b>
      <span>Read the release</span>
    </a>
  );
}

function Hero() {
  const { data } = useShared<Board>("/api/coins", 12_000);
  const { config } = useSite();
  const cv = useRef<HTMLCanvasElement>(null),
    box = useRef<HTMLDivElement>(null),
    ring = useRef<Ring | null>(null);
  const [i, setI] = useState(0);
  const recent = (data?.coins ?? []).filter((c) => c.symbol).slice(0, 8);
  const newest = recent[0]?.mint;
  const cur: Coin | undefined = recent[i % Math.max(1, recent.length)];

  useEffect(() => {
    const r = createRing(cv.current!, box.current!, { still: SHOT });
    ring.current = r;
    r.launch();
    return () => {
      r.destroy();
      ring.current = null;
    };
  }, []);
  // A new launch takes the ring at once. Otherwise it walks through the latest ones.
  useEffect(() => {
    if (!newest) return;
    setI(0);
    if (!SHOT) ring.current?.launch();
  }, [newest]);
  useEffect(() => {
    if (SHOT) return;
    const t = setInterval(() => {
      if (document.hidden) return;
      setI((v) => v + 1);
      ring.current?.launch();
    }, 9000);
    return () => clearInterval(t);
  }, [newest]);

  const peers = config?.freenet?.peers;
  return (
    <section className="rhero">
      <canvas ref={cv} aria-hidden="true" />
      <div className="wrap rhero-in">
        <div>
          <NewsLink />
          <h1 className="h-display">Every launch gets a site nobody can take down.</h1>
          <dl className="stat mono">
            <div>
              <dt>SERVER:</dt>
              <dd className="hl">NONE</dd>
            </div>
            {peers != null && (
              <div>
                <dt>CONNECTED TO:</dt>
                <dd>{peers} PEERS</dd>
              </div>
            )}
            <div>
              <dt>LAUNCHES TODAY:</dt>
              <dd>{data?.stats?.today ?? "–"}</dd>
            </div>
          </dl>
          <p className="lead">
            Launch a coin on Solana and its site goes straight onto Freenet, held by people’s own computers. No host to email. It stays online as long as one peer
            keeps it.
          </p>
          <div className="hero-cta">
            <Link to="/launch" className="btn-primary">
              Launch a coin
            </Link>
            <Link to="/live" className="btn-ghost">
              Explore launches
            </Link>
          </div>
          <TokenPill />
        </div>
        <div className="ring" ref={box}>
          {cur ? (
            <Link to={`/c/${cur.mint}`} className="ring-now" key={cur.mint}>
              <Avatar coin={cur} size={76} />
              <b>${cur.symbol}</b>
              <span className="mono">{cur.freenet ? short(cur.freenet.key, 8) : "Publishing to Freenet…"}</span>
              {cur.freenet && <span className="mono hl">On Freenet</span>}
            </Link>
          ) : (
            <Link to="/launch" className="ring-now">
              <b>The ring is open</b>
              <span>The first coin site lands here</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function Now() {
  const { data } = useShared<Board>("/api/coins", 12_000);
  const coins = data?.coins?.filter((c) => c.symbol).slice(0, 4) ?? [];
  return (
    <section className="band wrap" id="now">
      <div className="band-h">
        <h2 className="h2">On the ring now</h2>
        {coins.length > 0 && <Link to="/live">See every launch</Link>}
      </div>
      {coins.length > 0 ? (
        <div className="pkts">
          {coins.map((c) => (
            <Packet c={c} key={c.mint} />
          ))}
        </div>
      ) : (
        <div className="first">
          <p>{data ? "No launches yet. The first coin here gets the first site on the ring." : "Reading the chain…"}</p>
          {data && (
            <Link to="/launch" className="btn-ghost">
              Be the first
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

function News() {
  return (
    <section className="news">
      <div className="wrap news-in">
        <h2>On Christmas Day, the web got a version without servers.</h2>
        <div className="news-r">
          <ol>
            <li>
              <time className="mono">25 Dec 2026</time>
              <p>
                <b>Freenet 1.0 is out.</b> Ian Clarke releases a network where sites and apps run on the computers of the people who use them.
              </p>
            </li>
            <li>
              <time className="mono">26 Dec 2026</time>
              <p>
                <b>UNHOSTED opens on top of it.</b> Launch a coin and its site is published to that network, with an address of its own.
              </p>
            </li>
          </ol>
          <div className="news-a">
            <a className="btn-ink" href={FREENET.news} target="_blank" rel="noreferrer">
              Read the Freenet 1.0 release
            </a>
            <a href={FREENET.quickstart} target="_blank" rel="noreferrer">
              Run your own peer
            </a>
          </div>
          <small>UNHOSTED is built on Freenet. It is not made, backed or endorsed by Freenet Project Inc, the nonprofit behind the network.</small>
        </div>
      </div>
    </section>
  );
}

function Steps() {
  const s = [
    ["Create coin", "Name, ticker, image. The coin and its curve go live on Raydium LaunchLab."],
    ["Publish to Freenet", "Its site is built from what you typed and published by our peer. You get the address and a link anyone can open."],
    ["Buy first", "Your first buy sits in the same transaction as the launch, at the opening price."],
  ];
  return (
    <section className="band wrap">
      <h2 className="h2">One signature, three things done</h2>
      <ol className="line3">
        {s.map(([t, d]) => (
          <li key={t}>
            <h3>{t}</h3>
            <p>{d}</p>
          </li>
        ))}
      </ol>
      <Link to="/launch" className="btn-primary">
        Launch a coin
      </Link>
    </section>
  );
}

function Compare() {
  const rows = [
    ["The host closes the account.", "There is no account. The site is a signed file that peers pass on."],
    ["The dev stops paying the bill.", "There is no bill for the coin. Our own peer keeps every site published here."],
    ["The domain runs out.", "The address is made from the site’s own key. It can’t expire or be sold."],
    ["We disappear.", "Anyone who runs Freenet can hold the site. If nobody does, it fades. One peer is enough."],
  ];
  return (
    <section className="band wrap cmp">
      <h2 className="h2">How a coin site usually dies</h2>
      <div className="cmp-t">
        {rows.map(([a, b]) => (
          <div key={a}>
            <s>{a}</s>
            <p>{b}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function OwnSite() {
  const { config } = useSite();
  const site = config?.freenet?.site ?? null;
  return (
    <section className="band wrap own">
      <div>
        <h2 className="h2">This domain is only a door</h2>
        <p className="lead">
          UNHOSTED’s own site is on Freenet too, with the list of every launch. You need the normal web to connect a wallet and see live prices. You don’t need it for
          anything that has to last.
        </p>
      </div>
      <div className="own-c">
        <Address site={site} full waiting="Our peer is publishing it" />
        <div className="pkt-s">
          <Checked site={site} />
        </div>
        <Doors site={site} />
      </div>
    </section>
  );
}

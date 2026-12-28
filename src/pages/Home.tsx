import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, TokenPill } from "../components/Bits";
import { Address, Checked, Doors, Packet } from "../components/Freenet";
import { useShared } from "../lib/hooks";
import { useSite } from "../lib/site";
import { SHOT } from "../lib/preview";
import { short } from "../lib/format";
import { createRing, type Ring } from "../ring/ring";
import { createStory } from "../ring/story";
import type { Rack } from "../visuals/rack";
import { Mark } from "../brand/Mark";
import { FREENET } from "../../shared/brand";
import type { Board, Coin } from "../lib/api";

export default function Home() {
  return (
    <main className="home">
      <Hero />
      <Story />
      <News />
      <Now />
      <Compare />
      <OwnSite />
      <Last />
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

// How far a tall section has been scrolled through, 0 to 1.
function useProgress(ref: React.RefObject<HTMLElement>, on: (p: number) => void) {
  const cb = useRef(on);
  cb.current = on;
  useEffect(() => {
    const f = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      cb.current(Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - window.innerHeight))));
    };
    f();
    window.addEventListener("scroll", f, { passive: true });
    window.addEventListener("resize", f);
    return () => {
      window.removeEventListener("scroll", f);
      window.removeEventListener("resize", f);
    };
  }, [ref]);
}

// Marks a block once it has come into view, so its lines can rise in.
function useSeen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(SHOT);
  useEffect(() => {
    if (seen || !ref.current) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setSeen(true), { threshold: 0.25 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen ? " in" : ""] as const;
}

function Hero() {
  const { data } = useShared<Board>("/api/coins", 12_000);
  const sec = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null),
    copy = useRef<HTMLDivElement>(null),
    rack = useRef<Rack | null>(null),
    at = useRef(0);
  const [flat, setFlat] = useState(false);
  const today = data?.stats?.today ?? 0;

  useEffect(() => {
    let gone = false;
    import("../visuals/rack")
      .then((m) => {
        if (gone) return;
        rack.current = m.createRack(stage.current!, { still: SHOT });
        rack.current.scroll(at.current);
      })
      .catch(() => setFlat(true)); // no WebGL: the flat mark takes its place
    return () => {
      gone = true;
      rack.current?.destroy();
      rack.current = null;
    };
  }, []);
  useProgress(sec, (p) => {
    at.current = p;
    rack.current?.scroll(p);
    const c = copy.current;
    if (c) {
      const k = Math.max(0, Math.min(1, (p - 0.12) / 0.3));
      c.style.transform = `translateY(${-k * 90}px)`;
      c.style.opacity = String(1 - k);
      c.style.visibility = k >= 1 ? "hidden" : "";
    }
    sec.current?.style.setProperty("--night", String(Math.max(0, Math.min(1, (p - 0.86) / 0.1))));
  });
  // The header sits on orange until the black unit has filled the screen.
  useEffect(() => {
    const f = () => {
      const el = sec.current;
      if (el) document.documentElement.toggleAttribute("data-day", -el.getBoundingClientRect().top < (el.offsetHeight - window.innerHeight) * 0.82);
    };
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => {
      window.removeEventListener("scroll", f);
      document.documentElement.removeAttribute("data-day");
    };
  }, []);

  return (
    <section className="day" ref={sec}>
      <div className="day-in">
        <div className="day-3d" ref={stage}>
          {flat && <Mark size={420} />}
        </div>
        <div className="wrap day-copy" ref={copy}>
          <NewsLink />
          <h1 className="h-display">
            {["Every launch", "gets a site", "nobody can", "take down."].map((l, i) => (
              <span className="ln" key={l}>
                <span style={{ animationDelay: `${0.15 + i * 0.1}s` }}>{l}</span>{" "}
              </span>
            ))}
          </h1>
          <p className="lead">Launch a coin on Solana and its site goes onto Freenet, held by people’s own computers. It stays up as long as one peer keeps it.</p>
          <div className="hero-cta">
            <Link to="/launch" className="btn-ink">
              Launch a coin
            </Link>
            <Link to="/live" className="btn-line">
              Explore launches
            </Link>
          </div>
          <TokenPill />
          {today > 0 && <p className="mono day-n">{today} launched today</p>}
        </div>
      </div>
    </section>
  );
}

const STORY = [
  ["The coin is still on chain.", "Its site is gone.", "The host closed the account, the domain ran out, or the dev stopped paying. It happens to coins that are still trading."],
  ["You sign once.", "", "Name, ticker, image, first buy. The coin and its curve go up on Raydium LaunchLab in that one transaction."],
  ["Its site goes onto Freenet.", "", "Our peer builds the page, signs it with a key of its own and hands it to the network. The address is made from that key."],
  ["Peers go offline.", "One is enough.", "No host, account or domain to switch off. If every peer drops the site it fades, so anyone who cares can keep a copy."],
];

function Story() {
  const sec = useRef<HTMLElement>(null),
    cv = useRef<HTMLCanvasElement>(null),
    want = useRef(0);
  const [step, setStep] = useState(0);
  const [late, setLate] = useState(false); // the second line of steps 1 and 4 lands with the picture
  useProgress(sec, (p) => {
    want.current = p * 4;
  });
  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const s = createStory(cv.current!, { sans: css.getPropertyValue("--sans") || "sans-serif", mono: css.getPropertyValue("--mono") || "monospace" });
    let q = want.current,
      raf = 0,
      seen = false,
      last = "";
    const io = new IntersectionObserver((e) => (seen = e[0].isIntersecting));
    io.observe(sec.current!);
    const ro = new ResizeObserver(() => {
      s.fit();
      s.draw(q, performance.now());
    });
    ro.observe(cv.current!);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!seen) return;
      q += (want.current - q) * 0.14;
      if (SHOT) q = 2.95;
      s.draw(q, now);
      const n = q < 0.94 ? 0 : q < 1.95 ? 1 : q < 3.03 ? 2 : 3,
        l = n === 0 ? q > 0.42 : n === 3 ? q > 3.6 : false;
      if (last !== `${n}${l}`) {
        last = `${n}${l}`;
        setStep(n);
        setLate(l);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);
  return (
    <section className={`story${SHOT ? " shot" : ""}`} ref={sec}>
      <div className="story-in">
        <canvas ref={cv} aria-hidden="true" />
        <div className="wrap story-t">
          {STORY.map(([a, b, p], i) => (
            <div key={a} className={i === step ? "on" : i < step ? "was" : ""}>
              <h2>
                {a}
                {b && (
                  <em className={i === step && late ? "on" : ""}>
                    <span> {b}</span>
                  </em>
                )}
              </h2>
              <p>{p}</p>
            </div>
          ))}
          <ol className="story-n" aria-hidden="true">
            {STORY.map(([a], i) => (
              <li key={a} className={i <= step ? "on" : ""} />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Now() {
  const { data } = useShared<Board>("/api/coins", 12_000);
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
    }, 7000);
    return () => clearInterval(t);
  }, [newest]);

  return (
    <section className="now" id="now">
      <canvas ref={cv} aria-hidden="true" />
      <div className="wrap now-in">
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
              <b>{data ? "The ring is open" : "Reading the chain…"}</b>
              {data && <span>The first coin site lands here</span>}
            </Link>
          )}
        </div>
        <div className="now-r">
          <h2 className="h2">On the ring now</h2>
          {recent.length > 0 ? (
            <>
              <div className="pkts">
                {recent.slice(0, 4).map((c) => (
                  <Packet c={c} key={c.mint} />
                ))}
              </div>
              <Link to="/live" className="btn-ghost">
                See every launch
              </Link>
            </>
          ) : (
            <>
              <p className="lead">Every coin launched here shows up on the ring with its Freenet address, a link for any browser, and when our peer last checked it.</p>
              <Link to="/launch" className="btn-primary">
                Launch the first one
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function News() {
  const [ref, seen] = useSeen<HTMLElement>();
  return (
    <section className={`news${seen}`} ref={ref}>
      <div className="wrap">
        <p className="news-d" aria-label="25 December 2026">
          {"25.12.26".split("").map((c, i) => (
            <span key={i} style={{ transitionDelay: `${i * 0.05}s` }}>
              {c}
            </span>
          ))}
        </p>
        <div className="news-in">
          <h2>On Christmas Day, the web got a version without servers.</h2>
          <div className="news-r">
            <p>
              Ian Clarke’s team released <b>Freenet 1.0</b>, a network where sites and apps run on the computers of the people who use them. UNHOSTED is the launchpad built on
              it.
            </p>
            <div className="news-a">
              <a className="btn-ink" href={FREENET.news} target="_blank" rel="noreferrer">
                Read the release
              </a>
              <a href={FREENET.quickstart} target="_blank" rel="noreferrer">
                Run your own peer
              </a>
            </div>
            <small>Not made, backed or endorsed by Freenet Project Inc, the nonprofit behind the network.</small>
          </div>
        </div>
      </div>
    </section>
  );
}

function Compare() {
  const rows = [
    ["The host closes the account.", "There is no account. The site is a signed file that peers pass on."],
    ["The dev stops paying the bill.", "There is no bill for the coin. Any peer that holds the page keeps it up."],
    ["The domain runs out.", "The address is made from the site’s own key. It can’t expire or be sold."],
    ["We disappear.", "Anyone who runs Freenet can hold the site. If nobody does, it fades. One peer is enough."],
  ];
  return (
    <section className="band wrap cmp">
      <h2 className="h2">How a coin site usually dies</h2>
      <div className="cmp-t">
        {rows.map(([a, b]) => (
          <Row key={a} a={a} b={b} />
        ))}
      </div>
    </section>
  );
}

function Row({ a, b }: { a: string; b: string }) {
  const [ref, seen] = useSeen<HTMLDivElement>();
  return (
    <div className={seen.trim()} ref={ref}>
      <s>
        <span>{a}</span>
      </s>
      <p>{b}</p>
    </div>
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

function Last() {
  const [ref, seen] = useSeen<HTMLElement>();
  return (
    <section className={`last${seen}`} ref={ref}>
      <div className="wrap last-in">
        <h2>Launch a coin. Leave the host out of it.</h2>
        <Link to="/launch" className="btn-ink">
          Launch a coin
        </Link>
      </div>
      <Mark size={520} />
    </section>
  );
}

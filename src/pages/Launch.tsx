import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useWallet } from "@solana/wallet-adapter-react";
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import { Panel, Pill } from "../components/Bits";
import { Address, Doors } from "../components/Freenet";
import { NewsLink } from "./Home";
import { usePoll } from "../lib/hooks";
import { pctText } from "../components/Live";
import { getJSON, postJSON, type CoinDetail } from "../lib/api";
import { useSendTx, useSite } from "../lib/site";
import { CUSTOM, ENFORCE, FEE_RATE, LL, MAX_DEV_BUY_SOL, OUR_CURVE, STANDARD_CURVE, SUPPLY_TOKENS, bundleCompare, tokensFor } from "../../shared/curve";
import { BRAND, ECON, FEATURES } from "../../shared/brand";
import { COPY } from "../brand/copy";
import { pct, sol, tokens, usd } from "../lib/format";

type Stage = "idle" | "upload" | "build" | "sign" | "send" | "confirm" | "register" | "done";
const STAGES: { id: Stage; label: string }[] = [
  { id: "upload", label: "Upload image and details" },
  { id: "build", label: `Build the launch on the ${BRAND.name} curve` },
  { id: "sign", label: "Approve in your wallet" },
  { id: "send", label: "Send to Solana" },
  { id: "confirm", label: "Confirm on chain" },
  { id: "register", label: `Add to ${BRAND.name}` },
];
const MAX_DEV = MAX_DEV_BUY_SOL;
const MAX_SHARE = pctText(FEATURES.maxDevBuyShare);

// What a launch here comes with, from the config.
export function launchPills(): string[] {
  const out: string[] = [];
  if (CUSTOM) out.push(ENFORCE ? "Curve enforced on chain" : "Custom curve");
  else if (ENFORCE) out.push("Standard curve, enforced");
  if (FEATURES.oneTicker) out.push("One coin per ticker");
  if (FEATURES.scan) out.push("Bundle scan");
  if (FEATURES.airdrops) out.push("Holder airdrops");
  if (ECON.creatorFee > 0) out.push(`${pctText(ECON.creatorFee)} to the creator`);
  if (ECON.lp.burn >= 1) out.push("LP burned");
  out.unshift("Site on Freenet");
  return out;
}

export function feeBreakdown() {
  const parts = [`${pctText(LL.protocolFee)} LaunchLab`];
  if (ECON.platformFee > 0) parts.push(`${pctText(ECON.platformFee)} treasury`);
  if (ECON.creatorFee > 0) parts.push(`${pctText(ECON.creatorFee)} creator`);
  return parts.join(" · ");
}

export function lpText() {
  const l = ECON.lp;
  if (l.burn >= 1) return "LP burned";
  const parts: string[] = [];
  if (l.burn > 0) parts.push(`${pctText(l.burn)} burned`);
  if (l.creator > 0) parts.push(`${pctText(l.creator)} to the creator`);
  if (l.platform > 0) parts.push(`${pctText(l.platform)} to the treasury`);
  return `LP ${parts.join(", ")}`;
}
const MAX_IMG = 1_500_000;

type TickerState = { state: "idle" | "checking" | "free" | "taken" | "error"; by?: { mint: string; name: string } };

function readImage(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error("Could not read the image."));
    r.readAsDataURL(file);
  });
}

export default function Launch() {
  const { publicKey } = useWallet();
  const { openWallet, solUsd, toast } = useSite();
  const sendTx = useSendTx();

  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [imgErr, setImgErr] = useState<string | null>(null);
  const [website, setWebsite] = useState("");
  const [twitter, setTwitter] = useState("");
  const [telegram, setTelegram] = useState("");
  const [dev, setDev] = useState("0");
  const [ticker, setTicker] = useState<TickerState>({ state: "idle" });
  const [stage, setStage] = useState<Stage>("idle");
  const [err, setErr] = useState<string | null>(null);
  const [launched, setLaunched] = useState<{ mint: string } | null>(null);
  const own = useOwnMint(publicKey?.toBase58());
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const sym = symbol.trim().replace(/^\$/, "").toUpperCase();
  const devSol = Math.max(0, Number(dev) || 0);
  const devTokens = tokensFor(OUR_CURVE, devSol);
  const devTooBig = devSol > MAX_DEV;

  // Live ticker check: one coin per ticker.
  useEffect(() => {
    if (!sym) return setTicker({ state: "idle" });
    if (!FEATURES.oneTicker) return setTicker(/^[A-Z0-9]{1,10}$/.test(sym) ? { state: "idle" } : { state: "error" });
    if (!/^[A-Z0-9]{1,10}$/.test(sym)) return setTicker({ state: "error" });
    setTicker({ state: "checking" });
    const t = setTimeout(() => {
      getJSON<{ free: boolean; by?: { mint: string; name: string } }>(`/api/coins?ticker=${encodeURIComponent(sym)}`)
        .then((r) => setTicker(r.free ? { state: "free" } : { state: "taken", by: r.by }))
        .catch(() => setTicker({ state: "idle" }));
    }, 400);
    return () => clearTimeout(t);
  }, [sym]);

  async function pickFile(f: File | undefined) {
    setImgErr(null);
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) return setImgErr("Use a PNG, JPG, WEBP or GIF.");
    if (f.size > MAX_IMG) return setImgErr("The image has to be under 1.5 MB.");
    setImage(await readImage(f));
  }

  const ready = !!name.trim() && /^[A-Z0-9]{1,10}$/.test(sym) && ticker.state !== "taken" && !!image && !devTooBig && (!own.on || !!own.key);
  const busy = stage !== "idle" && stage !== "done";

  async function launch() {
    if (!publicKey) return openWallet();
    if (!ready || busy) return;
    setErr(null);
    try {
      setStage("upload");
      const up = await postJSON<{ uri: string }>("/api/upload", { name: name.trim(), symbol: sym, description, website, twitter, telegram, image });
      setStage("build");
      const built = await postJSON<{ tx: string; mint: string }>("/api/build-launch", {
        owner: publicKey.toBase58(),
        name: name.trim(),
        symbol: sym,
        uri: up.uri,
        devBuySol: devSol,
        ...(own.key ? { mint: own.key.publicKey.toBase58() } : {}),
      });
      await sendTx(built.tx, (s) => setStage(s), own.key ?? undefined);
      own.clear();
      setStage("register");
      await postJSON("/api/register", { mint: built.mint }).catch(() => toast(`Launched. ${BRAND.name} will list it in a moment.`));
      setLaunched({ mint: built.mint });
      setStage("done");
    } catch (e: any) {
      setErr(String(e?.message || e).replace(/^Error: /, ""));
      setStage("idle");
    }
  }

  const stageIndex = STAGES.findIndex((s) => s.id === stage);

  return (
    <main className="page">
      <div className="wrap">
        <div className="page-head">
          <NewsLink />
          <h1 className="h-page">{COPY.launch.title}</h1>
          <p className="lead">{COPY.launch.lead}</p>
        </div>

        <div className="launch-grid">
          <div className="launch-l">
            <Panel
              title={
                <>
                  <span className="mono step">1</span> Create coin
                </>
              }
            >
              <p className="hint">Name, ticker and image go on chain for good once it launches.</p>
              <div className="row2">
                <label className="field">
                  <span className="field-l">Coin name</span>
                  <input className="input" value={name} maxLength={32} placeholder="Name your coin" onChange={(e) => setName(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-l">Ticker</span>
                  <div className="input-wrap">
                    <span className="input-pre">$</span>
                    <input
                      className="input has-pre"
                      value={symbol}
                      maxLength={11}
                      placeholder={COPY.launch.tickerPlaceholder ?? BRAND.ticker}
                      onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                    />
                  </div>
                  <span className={`field-note t-${ticker.state}`}>
                    {ticker.state === "checking" && "Checking…"}
                    {ticker.state === "free" && `$${sym} is free here`}
                    {ticker.state === "taken" && (
                      <>
                        Still trading here
                        {ticker.by ? (
                          <>
                            {" "}
                            as <Link to={`/c/${ticker.by.mint}`}>{ticker.by.name}</Link>
                          </>
                        ) : null}
                        . One coin per ticker.
                      </>
                    )}
                    {ticker.state === "error" && "Letters and digits, up to 10."}
                  </span>
                </label>
              </div>
              <label className="field">
                <span className="field-l">
                  Description <span className="dim">(optional)</span>
                </span>
                <textarea
                  className="input"
                  rows={3}
                  maxLength={600}
                  value={description}
                  placeholder="Write a short description"
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>
              <div className="field">
                <span className="field-l">Coin image</span>
                <button
                  type="button"
                  className={`drop${drag ? " drag" : ""}${image ? " has" : ""}`}
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                  }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDrag(false);
                    pickFile(e.dataTransfer.files?.[0]);
                  }}
                >
                  {image ? (
                    <>
                      <img src={image} alt="" />
                      <span>Change image</span>
                    </>
                  ) : (
                    <>
                      <b>Choose a PNG, JPG or WEBP</b>
                      <span className="dim">Square artwork, up to 1.5 MB</span>
                    </>
                  )}
                </button>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => pickFile(e.target.files?.[0])} />
                {imgErr && <span className="field-note t-taken">{imgErr}</span>}
              </div>
              <div className="row3">
                <label className="field">
                  <span className="field-l">
                    Website <span className="dim">(optional)</span>
                  </span>
                  <input className="input" value={website} placeholder="https://" onChange={(e) => setWebsite(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-l">
                    X <span className="dim">(optional)</span>
                  </span>
                  <input className="input" value={twitter} placeholder="https://x.com/…" onChange={(e) => setTwitter(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-l">
                    Telegram <span className="dim">(optional)</span>
                  </span>
                  <input className="input" value={telegram} placeholder="https://t.me/…" onChange={(e) => setTelegram(e.target.value)} />
                </label>
              </div>
            </Panel>

            <Panel
              title={
                <>
                  <span className="mono step">2</span> Publish to Freenet
                </>
              }
              aside="automatic"
            >
              <p className="hint">This site is built from the details above. Our peer publishes it as soon as the launch is on chain, and you get its address here.</p>
              <div className="sitepv" aria-label="Preview of the coin's Freenet site">
                <div className="sitepv-i">{image ? <img src={image} alt="" /> : <span className="dim">Image</span>}</div>
                <div>
                  <b>{name.trim() || "Your coin"}</b>
                  <span className="mono hl">${sym || "TICKER"}</span>
                  <p>{description.trim() || "Your description goes here."}</p>
                  <span className="dim">{["CA", website && "Website", twitter && "X", telegram && "Telegram", "Trade on Raydium"].filter(Boolean).join(" · ")}</span>
                </div>
              </div>
              <p className="hint small">Published means public. Other peers can hold copies we can't recall, so check your text and links first.</p>
            </Panel>

            <Panel
              title={
                <>
                  <span className="mono step">3</span> Buy first
                </>
              }
              aside="optional"
            >
              <p className="hint">Bought in the same transaction as the launch, at the opening price. Up to {MAX_SHARE} of supply.</p>
              <div className="devbuy">
                <div className="input-wrap devbuy-in">
                  <input className="input mono" inputMode="decimal" value={dev} onChange={(e) => setDev(e.target.value.replace(/[^0-9.]/g, ""))} />
                  <span className="input-post">SOL</span>
                </div>
                <div className="chips">
                  {FEATURES.devBuyChips
                    .filter((v) => v <= MAX_DEV)
                    .map((v) => (
                      <button key={v} className={`chip${devSol === v ? " on" : ""}`} onClick={() => setDev(String(v))}>
                        {v === 0 ? "None" : `${v} SOL`}
                      </button>
                    ))}
                </div>
              </div>
              <p className={`field-note ${devTooBig ? "t-taken" : ""}`}>
                {devTooBig
                  ? `At most ${MAX_DEV} SOL on this curve.`
                  : devSol > 0
                    ? `About ${tokens(devTokens)} tokens, ${pct(devTokens / SUPPLY_TOKENS, 1)} of supply.`
                    : "No first buy. You can still buy on the curve after launch like everyone else."}
              </p>
              {FEATURES.scan && FEATURES.creatorBoard && (
                <p className="hint warn">Sell more than half of your dev buy and you are left out of creator airdrops. Fund a bundle and you are left out for good.</p>
              )}
              {FEATURES.scan && !FEATURES.creatorBoard && (
                <p className="hint warn">The first buyers are traced to their funders. A bundle you fund shows on your coin's page.</p>
              )}
            </Panel>
          </div>

          <aside className="launch-r">
            {CUSTOM && <BundleMini />}
            {own.on && stage !== "done" && <OwnMint own={own} />}
            <Panel title="Launch summary" className="summary">
              <dl className="sum">
                <div>
                  <dt>Coin</dt>
                  <dd>
                    {name.trim() || <span className="dim">Name your coin</span>} {sym && <span className="mono hl">${sym}</span>}
                  </dd>
                </div>
                <div>
                  <dt>Curve</dt>
                  <dd className="mono">
                    {sol(OUR_CURVE.openMcSol, 0)} → {sol(OUR_CURVE.gradMcSol, 0)}
                  </dd>
                </div>
                <div>
                  <dt>Trade fee</dt>
                  <dd>
                    <span className="mono">{pctText(FEE_RATE)}</span> <span className="dim">{feeBreakdown()}</span>
                  </dd>
                </div>
                <div>
                  <dt>Graduation</dt>
                  <dd>
                    <span className="mono">{sol(OUR_CURVE.raiseSol, 0)}</span> <span className="dim">to a Raydium pool · {lpText()}</span>
                  </dd>
                </div>
                <div>
                  <dt>First buy</dt>
                  <dd className="mono">{devSol > 0 ? sol(devSol, devSol < 1 ? 2 : 1) : "None"}</dd>
                </div>
                <div>
                  <dt>Network</dt>
                  <dd>
                    <span className="mono">≈ 0.03 SOL</span> <span className="dim">accounts and fees</span>
                  </dd>
                </div>
              </dl>
              <div className="sum-on">
                <span className="k">What's on</span>
                <div className="pills">
                  {launchPills().map((p) => (
                    <Pill key={p}>{p}</Pill>
                  ))}
                </div>
              </div>

              {stage === "done" && launched ? (
                <div className="done">
                  <b>{COPY.launch.done}</b>
                  <Published mint={launched.mint} />
                  <Link className="btn-primary wide" to={`/c/${launched.mint}`}>
                    Open your coin <span aria-hidden="true">→</span>
                  </Link>
                </div>
              ) : (
                <button className="btn-primary wide" disabled={(!!publicKey && !ready) || busy} onClick={launch}>
                  {!publicKey
                    ? "Connect a wallet"
                    : busy
                      ? "Launching…"
                      : !name.trim()
                        ? "Name your coin"
                        : !sym
                          ? "Pick a ticker"
                          : !image
                            ? "Add an image"
                            : ticker.state === "taken"
                              ? "Ticker is taken"
                              : "Launch coin"}
                </button>
              )}
              {busy && (
                <ol className="stages">
                  {STAGES.map((s, i) => (
                    <li key={s.id} className={i < stageIndex ? "done" : i === stageIndex ? "on" : ""}>
                      {s.label}
                    </li>
                  ))}
                </ol>
              )}
              {err && <p className="err">{err}</p>}
              <p className="hint small">Your wallet signs once. The coin, its pool and your first buy are created in that one transaction.</p>
            </Panel>
          </aside>
        </div>
      </div>
    </main>
  );
}

// /launch?own (for the owner, in Swedish): launch with a CA made in advance.
// The coin address's key is read and used in this browser only. The server gets the public address and nothing else.
function useOwnMint(wallet?: string) {
  const on = new URLSearchParams(window.location.search).has("own");
  const [key, setKey] = useState<Keypair | null>(null);
  const [error, setError] = useState<string | null>(null);
  const read = (raw: string) => {
    setError(null);
    setKey(null);
    const t = raw.trim();
    if (!t) return;
    try {
      const k = Keypair.fromSecretKey(t.startsWith("[") ? Uint8Array.from(JSON.parse(t)) : bs58.decode(t));
      if (k.publicKey.toBase58() === wallet) return setError("Det här är plånbokens nyckel. Ta bort den och använd coinens nyckel.");
      setKey(k);
    } catch {
      setError("Det gick inte att läsa nyckeln. Den ska vara coinens privata nyckel, inte CA:n.");
    }
  };
  return { on, key, error, read, clear: () => setKey(null) };
}

function OwnMint({ own }: { own: ReturnType<typeof useOwnMint> }) {
  const address = own.key?.publicKey.toBase58();
  return (
    <Panel title="Egen CA">
      <p className="hint">Klistra in den privata nyckeln till CA:n. Den stannar i din webbläsare och skickas aldrig till sajten. Använd aldrig en plånboks nyckel här.</p>
      <input
        className="input mono"
        type="password"
        autoComplete="off"
        spellCheck={false}
        aria-label="CA:ns privata nyckel"
        onChange={(e) => own.read(e.target.value)}
      />
      {own.error && <p className="err">{own.error}</p>}
      {address && (
        <p className="hint own-ca">
          Coinen får CA: <b className="mono">{address}</b>
          {BRAND.ca && (address === BRAND.ca ? " ✓ samma som på sajten" : " – inte samma som $" + BRAND.ticker + " på sajten")}
        </p>
      )}
    </Panel>
  );
}

// Waits for our peer to publish the coin's site, then shows its address.
function Published({ mint }: { mint: string }) {
  const { data } = usePoll<CoinDetail>(`/api/coin?mint=${mint}`, 5_000);
  const site = data?.coin.freenet ?? null;
  return (
    <div className="own-c">
      <Address site={site} />
      <Doors site={site} />
    </div>
  );
}

function BundleMini() {
  const [f, setF] = useState(0.25);
  const c = useMemo(() => bundleCompare(f), [f]);
  const { solUsd } = useSite();
  return (
    <Panel title="If a bundle hit this curve" aside="live">
      <span className="k mono">TO BUY UP {Math.round(f * 100)}% OF SUPPLY</span>
      <div className="seg small" role="tablist">
        {[0.1, 0.25, 0.5].map((v) => (
          <button key={v} role="tab" aria-selected={f === v} className={f === v ? "on" : ""} onClick={() => setF(v)}>
            {Math.round(v * 100)}%
          </button>
        ))}
      </div>
      <div className="mini-bars">
        <div>
          <span>{BRAND.name}</span>
          <div className="bar">
            <span className="bar-fill ours" style={{ width: "100%" }} />
          </div>
          <b className="mono">{sol(c.ours, 1)}</b>
        </div>
        <div>
          <span className="muted">Standard</span>
          <div className="bar">
            <span className="bar-fill std" style={{ width: `${Math.min(1, c.standard / c.ours) * 100}%` }} />
          </div>
          <b className="mono muted">{sol(c.standard, 1)}</b>
        </div>
      </div>
      <p className="hint small">
        <b className="hl">{c.times.toFixed(1)}×</b> the SOL{solUsd > 0 ? ` (${usd(c.ours * solUsd)} against ${usd(c.standard * solUsd)})` : ""}, fee included. A standard
        LaunchLab curve opens at {sol(STANDARD_CURVE.openMcSol, 0)}.
      </p>
    </Panel>
  );
}

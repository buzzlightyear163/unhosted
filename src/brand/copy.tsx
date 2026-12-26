// The texts on /launch, /live, /rewards, /docs and the coin pages. The home page's text is in src/pages/Home.tsx.
import type { Copy } from "../lib/copy-types";
import { Fee, GradSol, OpenSol, Raise, TotalFee } from "../components/Live";
import { FREENET } from "../../shared/brand";

const Out = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

export const COPY: Copy = {
  hero: {
    title: ["Every launch gets a site ", "nobody can take down."],
    lead: "Launch a coin on Solana and its site goes straight onto Freenet.",
    primary: "Launch a coin",
    curveStrip: false,
  },
  token: { label: "Our own coin" },
  strip: { label: "On the ring now", empty: "No launches yet." },
  end: { title: "Launch a coin.", lead: "", button: "Launch a coin" },
  launch: {
    title: "Launch a coin",
    lead: "One signature. The coin goes live on Raydium LaunchLab and its site goes onto Freenet.",
    done: "Your coin is live.",
    tickerPlaceholder: "TICKER",
  },
  explore: { title: "Every launch on the ring", lead: "Each coin here has its own site on Freenet. Copy the address, or open it through our gateway." },
  rewards: {
    title: "The treasury",
    lead: (
      <>
        <Fee /> of every trade on the curve goes to the UNHOSTED treasury. The first thing it covers is the always-on peer that keeps every coin’s site.
      </>
    ),
    steps: [
      { title: "Trades pay in", text: "The fee collects in LaunchLab’s vault for this platform, on chain." },
      { title: "The peer stays on", text: "One Freenet peer of our own publishes every site and keeps a copy of all of them." },
      { title: "Every payout is listed", text: "Whatever leaves the treasury shows below with its transaction." },
    ],
  },
  coin: {
    ours: "Launched on UNHOSTED",
    tokenNote: (
      <>
        <b>UNHOSTED’s own coin.</b> It trades on Raydium LaunchLab.
      </>
    ),
    proofNote: (
      <>
        <b>Proof launch.</b> The first coin launched on UNHOSTED, kept to show the launch working. It is not the $UNHOSTED coin.
      </>
    ),
    notOurs: "This coin is on LaunchLab but was not launched on UNHOSTED, so it has no Freenet site from us.",
  },
  docs: {
    title: "How it works",
    lead: "What Freenet is, how a coin’s site gets there, and what we can’t promise.",
    extra: [
      {
        id: "freenet",
        title: "What Freenet is",
        body: (
          <>
            <p>
              Freenet is a network of ordinary computers, called peers, that hold and pass on sites and apps for each other. There is no company server in the middle.
              Ian Clarke’s team released version 1.0 on 25 December 2026. <Out href={FREENET.news}>Read the release</Out>
            </p>
            <p>
              UNHOSTED is built on Freenet. It is not made, backed or endorsed by Freenet Project Inc, the nonprofit behind the network, and $UNHOSTED is not a Freenet
              coin.
            </p>
          </>
        ),
      },
      {
        id: "publishing",
        title: "How a site gets published",
        body: (
          <>
            <ul className="facts">
              <li>
                <b>You launch.</b> Your wallet signs once and the coin goes live on Raydium LaunchLab.
              </li>
              <li>
                <b>Our peer builds the site.</b> It takes the name, ticker, image, description, links and contract address and makes one small page.
              </li>
              <li>
                <b>It signs and publishes.</b> Each site gets its own key, and its Freenet address comes from that key. Our peer holds the key, so the page can be
                corrected but never moved.
              </li>
              <li>
                <b>It keeps checking.</b> Our peer stays subscribed to the newest sites and reads every site back every few minutes. That is the time you see on each
                coin.
              </li>
            </ul>
            <p>Freenet pages can’t load anything from outside, so the coin’s page there has no live price. Live numbers are on this site.</p>
          </>
        ),
      },
      {
        id: "opening",
        title: "Two ways to open a site",
        body: (
          <ul className="facts">
            <li>
              <b>On Freenet.</b> Run a peer on your computer and the site opens from the network itself. You also help hold what you open.{" "}
              <Out href={FREENET.quickstart}>Get a peer</Out>
            </li>
            <li>
              <b>Via our gateway.</b> A normal link for any browser. The gateway is a server we run, so it can go down. The site behind it doesn’t depend on it.
            </li>
          </ul>
        ),
      },
      {
        id: "limits",
        title: "What we can’t promise",
        body: (
          <ul className="facts">
            <li>
              <b>Freenet is still experimental.</b> Its founder says so himself. Expect slow moments and bugs.
            </li>
            <li>
              <b>A site needs at least one peer.</b> “Nobody can take it down” means there is no host, account or domain to switch off. If every peer drops a site,
              ours included, it fades from the network.
            </li>
            <li>
              <b>We can’t count the peers.</b> Freenet does not say how many peers hold a site, so we show when ours last checked it instead of a number we would have
              to make up.
            </li>
            <li>
              <b>We can stop holding a site.</b> Illegal content and impersonation are dropped from our peer, our gateway and Explore. Copies other peers hold are out
              of our hands.
            </li>
          </ul>
        ),
      },
    ],
    curve: {
      title: "The curve",
      body: (
        <p>
          Every coin launches on Raydium LaunchLab’s standard curve. It opens at <OpenSol /> (<OpenSol usd /> at today’s SOL) and graduates at <GradSol /> after raising{" "}
          <Raise />, when it moves to a Raydium pool.
        </p>
      ),
    },
    faq: [
      { q: "Do I need Freenet to launch?", a: "No. You need a Solana wallet. Our peer does the publishing." },
      { q: "What if UNHOSTED goes away?", a: "The coin is on Solana and doesn’t need us. Its site stays on Freenet for as long as someone’s peer keeps it, and anyone can." },
      { q: "Can I change my coin’s site later?", a: "The page follows the coin’s details on chain, which are fixed at launch. Check your text and links before you sign." },
      { q: "Is this site on Freenet too?", a: "Yes. A copy with every launch on it is published by the same peer. This domain exists because wallets and live prices need the normal web." },
      { q: "Is $UNHOSTED an official Freenet coin?", a: "No. Freenet Project Inc has nothing to do with this site or the coin." },
    ],
  },
  og: {
    lead: "Freenet 1.0 shipped on Christmas Day. This is the launchpad built on it.",
    chips: [
      <>
        SERVER: <i>NONE</i>
      </>,
      <>
        <i>
          <TotalFee />
        </i>{" "}
        per trade
      </>,
    ],
  },
};

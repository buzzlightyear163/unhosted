// Who this launchpad is, what a launch pays, which curve it uses and what is switched on.
// Shared by the site and the API. Change a value here and every page, the launch, /setup and /api/selftest follow.

export const BRAND = {
  name: "UNHOSTED", // wordmark and the platform name written on chain
  ticker: "UNHOSTED", // the project's own coin, without $
  tagline: "Every launch gets a site nobody can take down.",
  description:
    "Freenet 1.0 shipped on Christmas Day. UNHOSTED is a Solana launchpad built on it: every coin gets its own site on Freenet, held by peers instead of a server.",
  domain: "useunhosted.xyz", // without https://. SITE_URL in Vercel overrides it
  x: "UseUnhosted", // X handle without @. X_URL in Vercel overrides the link
  ca: "4essXfhUAgf2r56imrpdpuEnBaBU6k17LqaPZP5j7kb1", // ← THE ONE PLACE FOR THE CA. Paste $UNHOSTED's address here. It shows only once it exists on chain
};

// Freenet: the peer that publishes every coin's site, and the gateway that opens them in any browser.
// Both run on one small server (see public/peer/). GATEWAY_URL in Vercel overrides the address.
export const FREENET = {
  gateway: `https://gate.${BRAND.domain}`,
  localNode: "http://127.0.0.1:7509", // where a visitor's own Freenet peer answers
  news: "https://freenet.org/about/news/freenet-1-0/",
  quickstart: "https://freenet.org/quickstart/",
};

// Coins hidden from Explore, dropped by our peer and refused by our gateway (illegal content, impersonation).
// Copies other peers already hold are out of our hands, and the docs say so.
export const BLOCKED: string[] = [];

// The first coin launched through this platform, kept on the site as proof the launch flow works.
export const PROOF_LAUNCH = "";

// What every trade on the curve pays, on top of LaunchLab's own 0.25%.
export const ECON = {
  platformFee: 0.01, // to the treasury (the platform wallet). 0 to 0.05
  creatorFee: 0, // to the coin's creator, every trade. LaunchLab allows at most 0.01
  lp: { burn: 1, platform: 0, creator: 0 }, // who gets the LP after graduation
};

// The curve every coin launches on: LaunchLab's own (opens ≈28 SOL, graduates ≈411 SOL after 85 SOL).
export const CURVE: CurveConfig = { mode: "standard" };

export const FEATURES = {
  oneTicker: false,
  scan: false,
  airdrops: false,
  creatorBoard: false,
  maxDevBuyShare: 0.1, // the first buy can take at most this share of supply
  devBuyChips: [0, 0.5, 1, 2, 5], // quick picks on /launch, in SOL
};

// Only used when FEATURES.airdrops is on.
export const STREAK_TIERS = [
  { hours: 0, mult: 1, label: "Under 12h" },
  { hours: 12, mult: 1.25, label: "12 hours" },
];

export type CurveConfig = { mode: "standard"; enforce?: boolean } | { mode: "custom"; openMcSol: number; run: number; enforce: boolean };

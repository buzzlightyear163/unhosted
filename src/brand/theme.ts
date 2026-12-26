// How UNHOSTED looks: The Ring. Warm near-black, one signal orange, off-white text.
import { themes, type Decor, type Theme } from "../lib/themes";
import type { FontSet } from "../lib/fonts";

export const THEME: Theme = {
  ...themes.graphite,
  bg: "#0e0c0a",
  bg2: "#120f0d",
  panel: "#161310",
  panel2: "#1d1915",
  panel3: "#28221d",
  text: "#f1ece3",
  soft: "#c9c1b5",
  muted: "#a39b8f",
  dim: "#857c70",
  accent: "#ff5a1f",
  accent2: "#ff8a5c",
  accent3: "#ffe2d5",
  brand: "#ff5a1f",
  brand2: "#c23c0b",
  onAccent: "#160700",
  btn: "#ff5a1f",
  btnInk: "#160700",
  ok: "#f1ece3",
  down: "#e58a7d",
};
export const FONTS: FontSet = "host";
export const DECOR: Decor = "none";
export const LAYOUT: Layout = { hero: "split", visual: "custom", sections: [] }; // the home page is written by hand in src/pages/Home.tsx

export type Layout = {
  hero: "split" | "center" | "board";
  visual: "curve" | "moat" | "custom";
  sections: ("strip" | "ledger" | "features" | "bundle" | "streaks" | "end")[];
};

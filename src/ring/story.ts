// The scroll story: a coin's site dies on a normal host, is launched again, is copied peer to peer, and outlives all peers but one.
// q runs 0..4, one unit per step. Everything here is a drawn example, not live data.
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t: number, a: number, b: number) => cl((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const eio = (k: number) => k * k * k * (k * (6 * k - 15) + 10);
const eo = (k: number) => 1 - (1 - k) ** 4;
const back = (k: number) => 1 + 2.5 * (k - 1) ** 3 + 1.5 * (k - 1) ** 2;
const rnd = (s: number) => {
  const v = Math.sin(s * 127.1 + 3.7) * 43758.5453;
  return v - Math.floor(v);
};
const TAU = Math.PI * 2,
  N = 28,
  KEEP = 5;
const BG = "#0e0c0a",
  HOT = "#ff5a1f",
  INK = "#f1ece3",
  SOFT = "#c9c1b5",
  MUTE = "#a39b8f",
  LINE = "#38302a",
  DK = "#160700";
const ORDER = Array.from({ length: N }, (_, i) => i)
  .filter((i) => i !== KEEP)
  .sort((a, b) => rnd(a + 9) - rnd(b + 9));

export function createStory(cv: HTMLCanvasElement, fonts: { sans: string; mono: string }) {
  const x = cv.getContext("2d")!;
  let W = 0,
    H = 0;
  const fit = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth;
    H = cv.clientHeight;
    cv.width = W * d;
    cv.height = H * d;
    x.setTransform(d, 0, 0, d, 0, 0);
  };
  const rr = (a: number, b: number, w: number, h: number, r: number) => {
    x.beginPath();
    x.roundRect(a, b, w, h, r);
  };
  const T = (s: string, a: number, b: number, size: number, col: string, o: { mono?: boolean; w?: number; c?: boolean } = {}) => {
    x.font = `${o.w ?? 500} ${size}px ${o.mono ? fonts.mono : fonts.sans}`;
    x.letterSpacing = size * (o.mono ? -0.02 : -0.04) + "px";
    x.textAlign = o.c ? "center" : "left";
    x.fillStyle = col;
    x.fillText(s, a, b);
  };
  const page = (cx: number, cy: number, w: number, dead: number, addr: string) => {
    const h = w * 0.64,
      L = cx - w / 2,
      t = cy - h / 2,
      u = w / 1000;
    const d = dead > 0.5;
    x.save();
    rr(L, t, w, h, 16 * u);
    x.fillStyle = d ? "#eceae6" : "#1b1613";
    x.fill();
    x.clip();
    x.fillStyle = d ? "#d9d6d0" : "#2b241e";
    x.fillRect(L, t, w, 66 * u);
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      x.arc(L + (34 + i * 26) * u, t + 33 * u, 7 * u, 0, TAU);
      x.fillStyle = d ? "#b6b1a8" : "#5a4e44";
      x.fill();
    }
    rr(L + 130 * u, t + 13 * u, 640 * u, 40 * u, 8 * u);
    x.fillStyle = d ? "#efedea" : "#14100d";
    x.fill();
    T(addr, L + 150 * u, t + 42 * u, 24 * u, d ? "#6b655e" : addr.startsWith("freenet") ? HOT : SOFT, { mono: true });
    if (d) {
      T("404", cx, t + 390 * u, 230 * u, "#26221e", { w: 600, c: true });
      T("This site can’t be reached.", cx, t + 475 * u, 38 * u, "#6b655e", { c: true });
    } else {
      const s = 300 * u,
        ix = L + w - s - 70 * u,
        iy = t + 150 * u;
      x.save();
      rr(ix, iy, s, s, 18 * u);
      x.clip();
      x.fillStyle = "#f6d9a8";
      x.fillRect(ix, iy, s, s);
      x.beginPath();
      x.arc(ix + s * 0.5, iy + s * 0.46, s * 0.24, 0, TAU);
      x.fillStyle = HOT;
      x.fill();
      x.beginPath();
      x.moveTo(ix, iy + s * 0.72);
      x.quadraticCurveTo(ix + s * 0.35, iy + s * 0.48, ix + s * 0.62, iy + s * 0.7);
      x.quadraticCurveTo(ix + s * 0.82, iy + s * 0.84, ix + s, iy + s * 0.66);
      x.lineTo(ix + s, iy + s);
      x.lineTo(ix, iy + s);
      x.fillStyle = "#2f4a43";
      x.fill();
      x.restore();
      T("Your Coin", L + 66 * u, t + 232 * u, 92 * u, INK, { w: 600 });
      T("$YOURS", L + 70 * u, t + 290 * u, 36 * u, HOT, { mono: true });
      x.strokeStyle = "#4a4038";
      x.lineWidth = Math.max(1, 2 * u);
      rr(L + 70 * u, t + 338 * u, 430 * u, 60 * u, 6 * u);
      x.stroke();
      T("CA  7xYo…uRs1", L + 92 * u, t + 378 * u, 27 * u, SOFT, { mono: true });
      rr(L + 70 * u, t + 430 * u, 210 * u, 66 * u, 6 * u);
      x.fillStyle = HOT;
      x.fill();
      T("Trade", L + 175 * u, t + 474 * u, 32 * u, DK, { w: 600, c: true });
      rr(L + 296 * u, t + 430 * u, 204 * u, 66 * u, 6 * u);
      x.stroke();
      T("Chart", L + 398 * u, t + 474 * u, 32 * u, INK, { c: true });
    }
    x.restore();
    if (!d) {
      rr(L, t, w, h, 16 * u);
      x.strokeStyle = "#4a4038";
      x.lineWidth = 1;
      x.stroke();
    }
  };

  const draw = (q: number, now: number) => {
    if (!W) return;
    x.clearRect(0, 0, W, H);
    const wide = W > 980;
    // On a wide screen the picture gets what is left beside the text column (.story-t > div in unhosted.css), never more.
    const edge = (W - Math.min(W, 1360)) / 2 + cl(W * 0.04, 18, 56),
      from = edge + Math.min(Math.min(W, 1360) * 0.4, 540) + 24,
      to = W - Math.max(20, edge - 140);
    const s = wide ? Math.min(H * 0.92, to - from) : Math.min(W * 0.98, H * 0.56); // the square everything sits in
    const cx = wide ? (from + to) / 2 : W / 2,
      cy = wide ? H / 2 + 20 : H - s / 2 - 12,
      R = s * 0.43,
      u = s / 1000;
    const pt = (i: number, r = R): [number, number] => {
      const a = -Math.PI / 2 + (i / N) * TAU;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };
    // 1: the site on a normal host
    if (q < 1.02) {
      const dead = q > 0.42 ? 1 : 0,
        out = eio(seg(q, 0.82, 1.02)),
        k = Math.max(0, 1 - Math.abs(q - 0.44) / 0.05);
      x.save();
      x.globalAlpha = 1 - out;
      x.translate(Math.sin(now / 18) * 9 * k * u, out * -80 * u);
      page(cx, cy, s * 0.92, dead, "yourcoin.xyz");
      x.restore();
    }
    // 2: one launch
    const fly = eio(seg(q, 1.86, 2.12));
    if (q > 0.86 && fly < 1) {
      const [tx, ty] = pt(0),
        inn = eo(seg(q, 0.9, 1.16)),
        press = q > 1.7 && q < 1.77,
        w = 640 * u,
        h = 690 * u;
      x.save();
      x.globalAlpha = inn;
      x.translate(mix(cx, tx, fly), mix(cy + (1 - inn) * 90 * u, ty, fly));
      const sc = mix(1, 0.03, fly) * (press ? 0.985 : 1);
      x.scale(sc, sc);
      rr(-w / 2, -h / 2, w, h, 12 * u);
      x.fillStyle = "#1a1613";
      x.fill();
      x.strokeStyle = "#4a4038";
      x.lineWidth = 1;
      x.stroke();
      T("Launch a coin", -w / 2 + 46 * u, -h / 2 + 76 * u, 46 * u, INK, { w: 600 });
      ([
        ["Name", "Your Coin", 1.12],
        ["Ticker", "YOURS", 1.3],
        ["First buy", "1 SOL", 1.46],
      ] as [string, string, number][]).forEach(([l, v, a], i) => {
        const y = -h / 2 + (150 + i * 134) * u;
        T(l, -w / 2 + 46 * u, y, 25 * u, MUTE, { mono: true });
        rr(-w / 2 + 46 * u, y + 16 * u, w - 92 * u, 72 * u, 6 * u);
        x.fillStyle = BG;
        x.fill();
        x.strokeStyle = LINE;
        x.stroke();
        const c = Math.floor(seg(q, a, a + 0.14) * v.length + 0.001);
        T(v.slice(0, c) + (c < v.length && c > 0 && now % 800 < 400 ? "|" : ""), -w / 2 + 70 * u, y + 64 * u, 34 * u, INK, { mono: true });
      });
      rr(-w / 2 + 46 * u, h / 2 - 122 * u, w - 92 * u, 80 * u, 6 * u);
      x.fillStyle = press ? "#ff8a5c" : HOT;
      x.fill();
      T(q >= 1.74 ? "Signed" : "Launch coin", 0, h / 2 - 70 * u, 36 * u, DK, { w: 600, c: true });
      x.restore();
    }
    // 3 and 4: the ring
    const grow = eio(seg(q, 1.8, 2.14));
    if (grow > 0) {
      const spread = seg(q, 2.14, 2.86) * (N / 2 + 1.2);
      const off = (i: number) => (i === KEEP ? 9 : 3.1 + 0.52 * (1 - (1 - ORDER.indexOf(i) / (N - 2)) ** 1.2));
      x.strokeStyle = LINE;
      x.lineWidth = 1.5;
      x.beginPath();
      x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * grow);
      x.stroke();
      // copies on their way across
      if (q > 2.2)
        for (let k = 0; k < 7; k++) {
          const t = (now / 2600 + k * 0.37) % 1,
            c = Math.floor(now / 2600 + k * 0.37),
            i = Math.floor(rnd(k * 7 + c * 3) * N),
            j = (i + 5 + Math.floor(rnd(k + c * 11) * 16)) % N;
          const lit = (m: number) => spread > Math.min(m, N - m) && q < off(m);
          if (!lit(i) || !lit(j)) continue;
          const [a, b] = pt(i),
            [e, f] = pt(j),
            m = [(a + e) / 2 + (cx - (a + e) / 2) * 0.12, (b + f) / 2 + (cy - (b + f) / 2) * 0.12],
            o = eio(t),
            px = (1 - o) ** 2 * a + 2 * (1 - o) * o * m[0] + o * o * e,
            py = (1 - o) ** 2 * b + 2 * (1 - o) * o * m[1] + o * o * f;
          x.strokeStyle = `rgba(255,90,31,${0.35 * Math.sin(t * Math.PI)})`;
          x.lineWidth = 1;
          x.beginPath();
          x.moveTo(a, b);
          x.quadraticCurveTo(m[0], m[1], e, f);
          x.stroke();
          x.fillStyle = HOT;
          x.fillRect(px - 3, py - 3, 6, 6);
        }
      for (let i = 0; i < N; i++) {
        if (i / N > grow) break;
        const [a, b] = pt(i),
          k = cl(spread - Math.min(i, N - i)),
          l = 1 - seg(q, off(i), off(i) + 0.03),
          r = mix(10, 17, k) * back(seg(grow * N, i, i + 3)) * mix(0.6, 1, l) * u * 1.15;
        if (k * l > 0) {
          x.fillStyle = `rgba(255,90,31,${0.2 * k * l})`;
          x.beginPath();
          x.arc(a, b, r * (2.1 + 0.25 * Math.sin(now / 500 + i)), 0, TAU);
          x.fill();
        }
        x.beginPath();
        x.arc(a, b, Math.max(0, r), 0, TAU);
        x.fillStyle = l < 0.5 ? BG : k > 0.5 ? HOT : "#7a6e62";
        x.fill();
        if (l < 1) {
          x.strokeStyle = "#5a4e44";
          x.lineWidth = 1.5;
          x.stroke();
        }
      }
      if (q > 3.64) {
        const k = (now / 1300) % 1,
          [a, b] = pt(KEEP);
        x.strokeStyle = `rgba(255,90,31,${(1 - k) * 0.8})`;
        x.lineWidth = 2;
        x.beginPath();
        x.arc(a, b, (20 + k * 60) * u, 0, TAU);
        x.stroke();
      }
      const pg = seg(q, 2.2, 2.42);
      if (pg > 0) {
        x.save();
        x.globalAlpha = cl(pg * 2);
        page(cx, cy, s * 0.56 * mix(0.6, 1, back(pg)), 0, "freenet · 9pQz…k3Wd");
        x.restore();
      }
    }
  };
  return { fit, draw };
}

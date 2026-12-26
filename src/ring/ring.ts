// The ring. Peers sit at a location 0..1 on a circle, links are mostly short with a few long ones (a small world).
// Shared by the site (React) and by the Freenet copy of the site (scripts/freenet_pages.mjs inlines it).

export type Ring = { launch: () => void; destroy: () => void };

export function createRing(cv: HTMLCanvasElement, box: HTMLElement, opts: { still?: boolean } = {}): Ring {
  const x = cv.getContext("2d")!;
  const N = 312;
  const still = !!opts.still || matchMedia("(prefers-reduced-motion:reduce)").matches;
  let sd = 7;
  const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const P = Array.from({ length: N }, (_, i) => ({
    a: ((i + R() * 0.7) / N) * 6.2832 - 1.57,
    r: 1 + (R() - 0.5) * (R() < 0.2 ? 0.085 : 0.022),
    s: 0.8 + R() * 1.1,
    f: R() * 6.28,
    v: 0.4 + R() * 1.1,
    run: 0,
    origin: 0,
    at: 0,
    l: [] as number[],
  }));
  const L: [number, number][] = [];
  for (let k = 0; k < 118; k++) {
    const i = (R() * N) | 0;
    const d = Math.max(6, ((Math.pow(R(), 1.25) * N) / 2) | 0);
    const j = (i + (R() < 0.5 ? d : N - d)) % N;
    L.push([i, j]);
    P[i].l.push(j);
    P[j].l.push(i);
  }
  type Fl = { i: number; j: number; t: number; d: number; depth: number; done?: boolean };
  let W = 0,
    H = 0,
    cx = 0,
    cy = 0,
    rad = 0,
    fl: Fl[] = [],
    run = 0,
    count = 0,
    raf = 0,
    alive = true,
    seen = true;

  type Pt = [number, number];
  const at = (p: (typeof P)[number]): Pt => [cx + Math.cos(p.a) * rad * p.r, cy + Math.sin(p.a) * rad * p.r];
  const mid = (A: Pt, B: Pt): Pt => {
    const mx = (A[0] + B[0]) / 2,
      my = (A[1] + B[1]) / 2,
      k = Math.min(0.38, (Math.hypot(A[0] - B[0], A[1] - B[1]) / rad) * 0.42);
    return [mx + (cx - mx) * k, my + (cy - my) * k];
  };
  const hit = (i: number, now: number, depth: number) => {
    const p = P[i];
    if (p.run === run) return;
    p.run = run;
    p.at = now;
    count++;
    if (depth >= 4 || count + fl.length >= 26) return;
    const near = [(i + 3 + ((R() * 9) | 0)) % N, (i + N - 3 - ((R() * 9) | 0)) % N];
    [...p.l, ...near]
      .filter((j) => P[j].run !== run)
      .slice(0, depth ? 3 : 6)
      .forEach((j, k) => fl.push({ i, j, t: now + 140 * k + R() * 160, d: 1000 + R() * 600, depth: depth + 1 }));
  };
  const start = (now: number) => {
    run++;
    count = 0;
    fl = [];
    let i = 0;
    do i = (R() * N) | 0;
    while (P[i].l.length < 2);
    P[i].origin = run;
    hit(i, now, 0);
  };
  const settle = () => {
    for (let k = 0; k < fl.length; k++) {
      fl[k].t = -9e3;
      hit(fl[k].j, -9e3, fl[k].depth);
    }
    draw(0);
  };
  const draw = (t: number) => {
    x.clearRect(0, 0, W, H);
    x.lineWidth = 1;
    x.strokeStyle = "rgba(241,236,227,.34)";
    x.beginPath();
    x.arc(cx, cy, rad, 0, 6.2832);
    x.stroke();
    x.strokeStyle = "rgba(241,236,227,.075)";
    x.beginPath();
    for (const [i, j] of L) {
      const A = at(P[i]),
        B = at(P[j]),
        M = mid(A, B);
      x.moveTo(A[0], A[1]);
      x.quadraticCurveTo(M[0], M[1], B[0], B[1]);
    }
    x.stroke();
    for (const f of fl) {
      const k = Math.min(1, (t - f.t) / f.d);
      if (k <= 0) continue;
      const A = at(P[f.i]),
        B = at(P[f.j]),
        M = mid(A, B);
      const e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
      const q: Pt = [A[0] + (M[0] - A[0]) * e, A[1] + (M[1] - A[1]) * e];
      const r: Pt = [M[0] + (B[0] - M[0]) * e, M[1] + (B[1] - M[1]) * e];
      const z: Pt = [q[0] + (r[0] - q[0]) * e, q[1] + (r[1] - q[1]) * e];
      x.strokeStyle = "rgba(255,90,31,.6)";
      x.beginPath();
      x.moveTo(A[0], A[1]);
      x.quadraticCurveTo(q[0], q[1], z[0], z[1]);
      x.stroke();
      if (k < 1) {
        x.fillStyle = "#ff5a1f";
        x.fillRect(z[0] - 2.5, z[1] - 2.5, 5, 5);
      }
    }
    // keep the middle clear for the coin label
    x.save();
    x.globalCompositeOperation = "destination-out";
    const G = x.createRadialGradient(cx, cy, rad * 0.3, cx, cy, rad * 0.56);
    G.addColorStop(0, "#000");
    G.addColorStop(1, "transparent");
    x.fillStyle = G;
    x.fillRect(cx - rad * 0.6, cy - rad * 0.6, rad * 1.2, rad * 1.2);
    x.restore();
    for (const p of P) {
      const [a, b] = at(p);
      if (run && p.run === run) {
        const g = Math.min(1, (t - p.at) / 900),
          o = p.origin === run;
        x.fillStyle = "#ff5a1f";
        x.beginPath();
        x.arc(a, b, o ? 6 : 3.4, 0, 6.2832);
        x.fill();
        if (g < 1) {
          x.strokeStyle = `rgba(255,90,31,${(1 - g) * 0.8})`;
          x.beginPath();
          x.arc(a, b, 4 + g * (o ? 40 : 16), 0, 6.2832);
          x.stroke();
        }
      } else {
        const w = 0.5 + 0.5 * Math.sin((t / 1000) * p.v + p.f);
        x.fillStyle = `rgba(241,236,227,${0.25 + w * w * 0.6})`;
        x.beginPath();
        x.arc(a, b, p.s, 0, 6.2832);
        x.fill();
      }
    }
  };
  const fit = () => {
    const d = Math.min(devicePixelRatio || 1, 2),
      b = cv.getBoundingClientRect(),
      q = box.getBoundingClientRect();
    if (!b.width || !q.width) return;
    W = b.width;
    H = b.height;
    cv.width = W * d;
    cv.height = H * d;
    x.setTransform(d, 0, 0, d, 0, 0);
    cx = q.left - b.left + q.width / 2;
    cy = q.top - b.top + q.height / 2;
    rad = q.width * 0.47;
    if (still) draw(0);
  };
  const loop = (t: number) => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    if (!seen) return;
    for (const f of [...fl])
      if (!f.done && t >= f.t + f.d) {
        f.done = true;
        hit(f.j, t, f.depth);
      }
    draw(t);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(cv);
  ro.observe(box);
  const io = new IntersectionObserver((e) => (seen = e[0].isIntersecting));
  io.observe(cv);
  fit();
  if (!still) raf = requestAnimationFrame(loop);
  return {
    launch() {
      start(still ? -9e3 : performance.now());
      if (still) settle();
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    },
  };
}

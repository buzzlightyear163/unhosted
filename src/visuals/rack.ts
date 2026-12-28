// The hero: the U built of server units in real-time 3D. Units drop in, answer the cursor, and are pulled apart as the page scrolls.
// The black one comes last and grows until it fills the screen, which is where the next section starts.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Rack = { scroll: (p: number) => void; destroy: () => void };
const cl = (v: number) => Math.max(0, Math.min(1, v));
const eo = (k: number) => 1 - (1 - cl(k)) ** 4;
const eio = (k: number) => ((k = cl(k)), k * k * k * (k * (6 * k - 15) + 10));

export function createRack(el: HTMLElement, opts: { still?: boolean; ready?: () => void } = {}): Rack {
  const still = !!opts.still || matchMedia("(prefers-reduced-motion:reduce)").matches;
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.VSMShadowMap;
  gl.domElement.setAttribute("aria-hidden", "true");
  el.appendChild(gl.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 80);

  // light: a big soft key from the upper left, orange bounced back from the ground
  scene.add(new THREE.HemisphereLight("#ffffff", "#ffb08a", 2.1));
  const key = new THREE.DirectionalLight("#ffffff", 2.0);
  key.position.set(-5.5, 6.5, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 14;
  key.shadow.blurSamples = 24;
  key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  scene.add(key);
  const rim = new THREE.DirectionalLight("#ffd0b0", 0.7);
  rim.position.set(7, -4, 5);
  scene.add(rim);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: "#8a2400", opacity: 0.36 }));
  ground.receiveShadow = true;
  scene.add(ground);

  const white = new THREE.MeshPhysicalMaterial({ color: "#f7f3ea", roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.22 });
  const slot = new THREE.MeshStandardMaterial({ color: "#c9bfb0", roughness: 0.6 });
  const black = new THREE.MeshPhysicalMaterial({ color: "#0b0705", roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const slotB = new THREE.MeshStandardMaterial({ color: "#1c1511", roughness: 0.5 });
  const led = new THREE.MeshStandardMaterial({ color: "#ff5a1f", emissive: "#ff5a1f", emissiveIntensity: 1.6 });
  const cw = 1.12,
    h = 0.62,
    g = 0.13,
    X = 1.02,
    D = 1.25;
  type U = { o: THREE.Group; x: number; y: number; at: number; up: number; v: number; off: number; spin: [number, number]; black: boolean; led: THREE.Mesh };
  const units: U[] = [];
  const hit: THREE.Object3D[] = [];
  const slotGeo = new RoundedBoxGeometry(0.11, 0.3, 0.02, 2, 0.008),
    ledGeo = new THREE.SphereGeometry(0.045, 20, 14);
  const unit = (x: number, y: number, w: number, at: number, blk = false) => {
    const o = new THREE.Group();
    const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, D, 5, 0.045), blk ? black : white);
    b.position.z = D / 2;
    b.castShadow = b.receiveShadow = true;
    b.userData.u = units.length;
    hit.push(b);
    o.add(b);
    const n = w < 2 ? 5 : 18;
    for (let i = 0; i < n; i++) {
      const s = new THREE.Mesh(slotGeo, blk ? slotB : slot);
      s.position.set(-w / 2 + 0.2 + i * 0.145, 0, D + 0.002);
      o.add(s);
    }
    const l = new THREE.Mesh(ledGeo, blk ? led : slot.clone());
    l.position.set(w / 2 - 0.15, 0, D - 0.01);
    o.add(l);
    o.position.set(x, y, 0);
    scene.add(o);
    const i = units.length;
    units.push({ o, x, y, at, up: 0, v: 0, off: (i * 0.618) % 1, spin: [((i * 0.37) % 1) - 0.5, ((i * 0.71) % 1) - 0.5], black: blk, led: l });
  };
  unit(0, 1.47 - 4 * (h + g), 2 * X + cw, 0);
  for (let row = 3; row >= 0; row--) for (const s of [-1, 1]) unit(s * X, 1.47 - row * (h + g), cw, 0.12 + (3 - row) * 0.13 + (s > 0 ? 0.06 : 0), row === 0 && s === 1);
  const blk = units.find((u) => u.black)!;

  let W = 0,
    H = 0,
    target = 0,
    p = 0,
    raf = 0,
    seen = true,
    t0 = -1,
    dead = false;
  const mouse = new THREE.Vector2(9, 9),
    drift = new THREE.Vector2(),
    ray = new THREE.Raycaster();
  const base = new THREE.Vector3(0.35, -7.6, 13.6),
    look = new THREE.Vector3(0.35, -0.05, 0.55);
  const fit = () => {
    W = el.clientWidth;
    H = el.clientHeight;
    if (!W || !H) return;
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    gl.setSize(W, H);
    const wide = W > 980;
    // the U takes the right of a wide screen and the lower part of a tall one
    const edge = (W - Math.min(W, 1360)) / 2 + Math.max(18, Math.min(56, W * 0.04)),
      from = edge + Math.max(46, Math.min(W * 0.074, H * 0.132, 128)) * 5.5 + 20, // where the headline ends
      to = W - Math.max(16, edge - 160);
    const need = wide ? Math.min(H * 0.84, (to - from) * 0.88) : Math.min(W * 0.72, H * 0.32);
    const dist = base.distanceTo(look);
    const world = 4.5; // what `need` pixels should cover
    cam.fov = (2 * Math.atan(((world / need) * H) / 2 / dist) * 180) / Math.PI;
    cam.aspect = W / H;
    cam.setViewOffset(W, H, wide ? W / 2 - (from + to) / 2 : 0, wide ? -H * 0.02 : -H * 0.335, W, H);
    cam.updateProjectionMatrix();
    if (still) frame(performance.now());
  };
  const frame = (now: number) => {
    if (t0 < 0) t0 = now;
    const t = still ? 99 : (now - t0) / 1000;
    p += (target - p) * (still ? 1 : 0.13);
    // pointer: the unit under it is pushed out of the rack
    let over = -1;
    if (!still && mouse.x < 2 && p < 0.05 && t > 1.6) {
      ray.setFromCamera(mouse, cam);
      over = (ray.intersectObjects(hit, false)[0]?.object.userData.u as number) ?? -1;
    }
    const pull = eio((t - 1.15) / 0.8);
    units.forEach((u, i) => {
      const drop = eo((t - u.at) / 0.55);
      const want = i === over ? 0.6 : 0;
      u.v = (u.v + (want - u.up) * 0.12) * 0.72;
      u.up += u.v;
      const idle = still ? 0 : Math.sin(t * 0.9 + u.off * 6.28) * 0.012 * cl(t - 2);
      let x = u.x,
        y = u.y,
        z = (1 - drop) * 14 + u.up + idle;
      u.o.rotation.set(0, 0, 0);
      if (u.black) {
        x += eio((pull - 0.18) / 0.82) * 0.62;
        y += eio((pull - 0.18) / 0.82) * 0.14;
        z += eio(pull / 0.55) * 0.35;
      } else {
        // scrolling takes the rack apart, top units first
        const k = eio((p - 0.06 - (units.length - 1 - i) * 0.035) / 0.42);
        z += k * 16;
        x += k * u.spin[0] * 5 + k * (u.x < 0 ? -1.5 : 1.5);
        y += k * u.spin[1] * 4;
        u.o.rotation.set(k * u.spin[1] * 2.4, k * u.spin[0] * 2.4, k * u.spin[0]);
      }
      u.o.visible = z < 13.4;
      u.o.position.set(x, y, z);
    });
    // the black unit ends up right in front of the camera
    const n = eio((p - 0.5) / 0.46);
    cam.position.copy(base);
    drift.x += ((mouse.x < 2 ? mouse.x : 0) - drift.x) * 0.05;
    drift.y += ((mouse.y < 2 ? mouse.y : 0) - drift.y) * 0.05;
    if (!still) cam.position.x += drift.x * 0.45 * (1 - n);
    if (!still) cam.position.y += drift.y * 0.3 * (1 - n);
    cam.lookAt(look);
    cam.updateMatrixWorld();
    if (n > 0) {
      const f = new THREE.Vector3((W > 980 ? -0.47 : 0) , W > 980 ? 0.04 : 0.45, 0.5).unproject(cam).sub(cam.position).normalize();
      const goal = cam.position.clone().addScaledVector(f, 1.15);
      blk.o.position.lerp(goal, n);
      const q = cam.quaternion.clone();
      blk.o.quaternion.identity().slerp(q, n);
      if (n > 0) blk.o.position.addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(blk.o.quaternion), -D * n);
    }
    (ground.material as THREE.ShadowMaterial).opacity = 0.36 * (1 - eio((p - 0.08) / 0.3));
    led.emissiveIntensity = 1.3 + (still ? 0.4 : Math.sin(t * 4) * 0.7);
    gl.render(scene, cam);
  };
  const loop = (now: number) => {
    if (dead) return;
    raf = requestAnimationFrame(loop);
    if (seen && !document.hidden) frame(now);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const b = el.getBoundingClientRect();
    mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  };
  window.addEventListener("pointermove", move, { passive: true });
  const ro = new ResizeObserver(fit);
  ro.observe(el);
  const io = new IntersectionObserver((e) => (seen = e[0].isIntersecting));
  io.observe(el);
  fit();
  opts.ready?.();
  if (!still) raf = requestAnimationFrame(loop);
  return {
    scroll(v) {
      target = v;
      if (still) frame(performance.now());
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      ro.disconnect();
      io.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((q) => q.dispose());
      });
      gl.dispose();
      gl.domElement.remove();
    },
  };
}

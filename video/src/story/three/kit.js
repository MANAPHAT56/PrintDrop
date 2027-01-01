/* global document, Path2D */
// ชุดโมเดล 3 มิติที่สร้างเองทั้งหมด: คน หยด ฟิกเกอร์ โคม เสื้อ เครื่องพิมพ์ และของในฉาก
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export { T };
export const V = (x, y, z) => new T.Vector3(x, y, z);
let seed = 7;
export const reseed = (n) => {
  seed = n;
};
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const tex = (w, h, draw, near = true) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  if (near) {
    t.magFilter = T.NearestFilter;
  }
  t.anisotropy = 8;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
};
export const noisy = (col, amt = 18, s = 64, extra) =>
  tex(s, s, (g, w, h) => {
    g.fillStyle = col;
    g.fillRect(0, 0, w, h);
    const d = g.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) {
      const n = (rnd() - 0.5) * amt;
      for (let k = 0; k < 3; k++) d.data[i + k] += n;
    }
    g.putImageData(d, 0, 0);
    extra?.(g, w, h);
  });
export const M = (col, o = {}) => new T.MeshStandardMaterial({ color: col, roughness: 0.8, ...o });
export const cloth = (col) => {
  const t = noisy(col, 13, 64, (g, W, H) => {
    for (let i = 0; i < 7; i++) {
      g.fillStyle = i % 2 ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.05)";
      g.fillRect(rnd() * W, 0, 2 + rnd() * 4, H);
    }
  });
  return new T.MeshStandardMaterial({ map: t, roughness: 0.95 });
};
export const mesh = (g, m, p, par, r) => {
  const o = new T.Mesh(g, m);
  if (p) o.position.set(...p);
  if (r) o.rotation.set(...r);
  o.castShadow = o.receiveShadow = true;
  par?.add(o);
  return o;
};
export const box = (w, h, d, m, p, par, r) => mesh(new T.BoxGeometry(w, h, d), m, p, par, r);
export const rbox = (w, h, d, rad, m, p, par, r) => mesh(new RoundedBoxGeometry(w, h, d, 3, rad), m, p, par, r);
export const cyl = (a, b, h, m, p, par, r, n = 16) => mesh(new T.CylinderGeometry(a, b, h, n), m, p, par, r);
export const sph = (r, m, p, par, s, n = 28) => {
  const o = mesh(new T.SphereGeometry(r, n, Math.round(n * 0.7)), m, p, par);
  if (s) o.scale.set(...s);
  return o;
};
const place = (o, a, b) => {
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
};
function joint(a, b, l1, l2, pole) {
  const d = b.clone().sub(a);
  let L = Math.min(d.length(), (l1 + l2) * 0.995);
  const n = d.normalize(),
    x = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
    h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize();
  return [a.clone().addScaledVector(n, x).addScaledVector(p, h), a.clone().addScaledVector(n, L)];
}
export function faceTex(o) {
  return (m) =>
    tex(
      1024,
      512,
      (g) => {
        g.fillStyle = o.skin;
        g.fillRect(0, 0, 1024, 512);
        const X = 256,
          Y = 262;
        g.fillStyle = "rgba(190,70,60,.20)";
        for (const s of [-1, 1]) {
          g.beginPath();
          g.ellipse(X + s * 62, Y + 44, 24, 17, 0, 0, 7);
          g.fill();
        }
        for (const s of [-1, 1]) {
          const e = X + s * 38;
          if (m.blink) {
            g.strokeStyle = "#22150f";
            g.lineWidth = 6;
            g.beginPath();
            g.moveTo(e - 16, Y);
            g.quadraticCurveTo(e, Y + 8, e + 16, Y);
            g.stroke();
          } else {
            g.fillStyle = "#fff";
            g.beginPath();
            g.ellipse(e, Y, 17, 14, 0, 0, 7);
            g.fill();
            g.fillStyle = o.eye || "#2a1a12";
            g.beginPath();
            g.arc(e + (m.look || 0) * 6, Y + (m.lookY || 0) * 4, 10.5, 0, 7);
            g.fill();
            g.fillStyle = "#fff";
            g.fillRect(e + (m.look || 0) * 6 + 1, Y - 7, 5, 5);
            g.strokeStyle = "#22150f";
            g.lineWidth = 5;
            g.beginPath();
            g.moveTo(e - 18, Y - 6);
            g.quadraticCurveTo(e, Y - 20, e + 18, Y - 6);
            g.stroke();
          }
          g.strokeStyle = o.hair;
          g.lineWidth = 9;
          g.lineCap = "round";
          g.beginPath();
          const w = m.worry || 0;
          g.moveTo(e - s * 16, Y - 33 - w * 9);
          g.quadraticCurveTo(e, Y - 38, e + s * 18, Y - 32 + w * 5);
          g.stroke();
        }
        const y = Y + 70;
        g.fillStyle = "#7c2f2c";
        g.strokeStyle = "#8a4138";
        g.lineWidth = 6;
        g.beginPath();
        if (m.mouth === "open") {
          g.ellipse(X, y, 15, 11, 0, 0, 7);
          g.fill();
        } else if (m.mouth === "smile") {
          g.moveTo(X - 24, y - 6);
          g.quadraticCurveTo(X, y + 24, X + 24, y - 6);
          g.closePath();
          g.fill();
          g.fillStyle = "#fff";
          g.fillRect(X - 16, y - 5, 32, 6);
        } else if (m.mouth === "flat") {
          g.moveTo(X - 15, y + 2);
          g.lineTo(X + 15, y);
          g.stroke();
        } else {
          g.moveTo(X - 17, y);
          g.quadraticCurveTo(X, y + 11, X + 17, y);
          g.stroke();
        }
      },
      false,
    );
}
export function person(o) {
  const G = new T.Group(),
    skin = M(o.skin, { roughness: 0.7 }),
    top = cloth(o.top),
    pants = cloth(o.pants || "#26304a"),
    shoe = M(o.shoe || "#eceff5"),
    hairM = M(o.hair, { roughness: 0.6, flatShading: true });
  const body = new T.Group();
  G.add(body);
  const pts = [
    [0.001, 0],
    [0.165, 0],
    [0.17, 0.08],
    [0.165, 0.2],
    [0.188, 0.36],
    [0.205, 0.45],
    [0.18, 0.525],
    [0.075, 0.575],
    [0.001, 0.58],
  ].map((p) => new T.Vector2(...p));
  const torso = mesh(new T.LatheGeometry(pts, 14), top, [0, 0.88, 0], body);
  torso.scale.set(1, 1, 0.68);
  cyl(0.055, 0.06, 0.12, skin, [0, 1.49, 0], body, null, 10);
  if (o.collar) mesh(new T.TorusGeometry(0.075, 0.018, 6, 14), M(o.collar), [0, 1.455, 0.004], body, [Math.PI / 2, 0, 0]);
  if (o.apron) {
    const am = cloth(o.apron);
    const a = mesh(new T.CylinderGeometry(0.196, 0.2, 0.6, 12, 1, true, -1.05, 2.1), am, [0, 1.06, 0.012], body);
    a.scale.z = 0.76;
    am.side = 2;
    for (const s of [-1, 1]) box(0.028, 0.3, 0.012, am, [s * 0.095, 1.43, 0.085], body, [-0.42, 0, s * -0.12]);
    if (o.logo !== false) {
      mesh(new T.PlaneGeometry(0.12, 0.14), new T.MeshStandardMaterial({ map: dripTex(), transparent: true }), [0, 1.2, 0.168], body);
    }
  }
  const head = new T.Group();
  head.position.set(0, 1.66, 0);
  body.add(head);
  const fm = new T.MeshStandardMaterial({ roughness: 0.75 }),
    mk = faceTex(o);
  const cache = {};
  const face = (m) => {
    const k = JSON.stringify(m);
    fm.map = cache[k] ||= mk(m);
    fm.needsUpdate = true;
  };
  face({});
  const hd = mesh(new T.SphereGeometry(0.148, 20, 16), fm, [0, 0, 0], head);
  hd.scale.set(0.93, 1.13, 0.98);
  sph(0.019, skin, [0, -0.018, 0.148], head, [0.9, 1.1, 1], 8);
  for (const s of [-1, 1]) sph(0.03, skin, [s * 0.137, -0.01, 0], head, [0.5, 1, 0.8], 8);
  if (o.cap) {
    const c = M(o.cap, { roughness: 0.85 });
    const d = mesh(new T.SphereGeometry(0.16, 18, 10, 0, 7, 0, 1.45), c, [0, 0.035, -0.004], head);
    d.scale.set(0.97, 0.95, 1.02);
    const v = cyl(0.125, 0.13, 0.014, c, [0, 0.052, 0.125], head, [0.12, 0, 0], 18);
    v.scale.z = 0.85;
    mesh(new T.PlaneGeometry(0.062, 0.072), new T.MeshStandardMaterial({ map: dripTex("#fff"), transparent: true }), [0, 0.115, 0.145], head, [-0.38, 0, 0]);
    const h = mesh(new T.SphereGeometry(0.153, 14, 10, Math.PI * 0.95, Math.PI * 1.1, 1.2, 0.85), hairM, [0, 0.01, -0.006], head);
    h.scale.set(0.95, 1.1, 1);
  } else {
    const h = mesh(new T.SphereGeometry(0.163, 12, 9, 0, 7, 0, 1.12), hairM, [0, 0.03, -0.01], head, [-0.22, 0, 0]);
    h.scale.set(1, 1.1, 1.04);
    mesh(new T.SphereGeometry(0.163, 12, 9, Math.PI * 0.93, Math.PI * 1.14, 0.7, o.long ? 1.45 : 1.15), hairM, [0, 0.008, -0.008], head).scale.set(0.925, 1.1, 1.0);
    if (o.long) rbox(0.27, 0.34, 0.1, 0.04, hairM, [0, -0.15, -0.1], head);
    if (o.bun) sph(0.075, hairM, [0, 0.2, -0.05], head, null, 10);
    for (let i = 0; i < 5; i++) mesh(new T.ConeGeometry(0.05, 0.078, 6), hairM, [-0.09 + i * 0.043, 0.128 - Math.abs(i - 2) * 0.01, 0.112 - Math.abs(i - 2) * 0.014], head, [2.5, 0, (i - 2) * 0.16]);
  }
  if (o.glasses) {
    const gm = M("#14171f", { roughness: 0.3, metalness: 0.3 });
    for (const s of [-1, 1]) mesh(new T.TorusGeometry(0.036, 0.0055, 6, 16), gm, [s * 0.05, 0.0, 0.142], head, [0, s * 0.28, 0]);
    box(0.028, 0.006, 0.006, gm, [0, 0.004, 0.152], head);
  }
  const seg = (r1, r2, l, m, n = 9) => {
    const s = mesh(new T.CylinderGeometry(r1, r2, l, n), m);
    body.add(s);
    return s;
  };
  const A = {};
  for (const s of [-1, 1]) {
    A[s] = {
      u: seg(0.061, 0.047, 0.27, top),
      e: sph(0.047, o.sleeves === false ? skin : top, null, body, null, 8),
      f: seg(0.047, 0.035, 0.25, o.sleeves === false ? skin : top),
      h: new T.Group(),
      S: V(s * 0.19, 1.375, 0),
      sh: sph(0.061, top, [s * 0.184, 1.372, 0], body, null, 10),
    };
    const h = A[s].h;
    rbox(0.07, 0.085, 0.036, 0.016, skin, [0, 0.035, 0], h);
    for (let i = 0; i < 4; i++) rbox(0.015, 0.055, 0.018, 0.006, skin, [-0.026 + i * 0.0175, 0.095, 0.002], h);
    rbox(0.017, 0.05, 0.018, 0.006, skin, [s * -0.043, 0.045, 0.01], h, [0, 0, s * 0.55]);
    body.add(h);
    A[s].t = seg(0.088, 0.066, 0.44, pants);
    A[s].k = sph(0.066, pants, null, body, null, 8);
    A[s].c = seg(0.066, 0.052, 0.42, pants);
    A[s].ft = rbox(0.1, 0.085, 0.25, 0.035, shoe, null, body);
  }
  const hand = (s, x, y, z, pole) => {
    const a = A[s],
      [e, b] = joint(a.S, V(x, y, z), 0.27, 0.26, pole || V(s * 0.5, -1, -0.35));
    place(a.u, a.e.position.copy(e), a.S);
    a.f.scale.y = 1;
    place(a.f, b, e);
    a.h.position.copy(b);
    a.h.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(e).normalize());
  };
  const foot = (s, x, y, z, hy = 0.92) => {
    const a = A[s],
      [k, b] = joint(V(s * 0.085, hy, 0), V(x, y + 0.07, z), 0.44, 0.43, V(0, 0.25, 1));
    place(a.t, k, V(s * 0.085, hy, 0));
    a.k.position.copy(k);
    place(a.c, b, k);
    a.ft.position.set(b.x, b.y - 0.035, b.z + 0.05);
  };
  for (const s of [-1, 1]) {
    hand(s, s * 0.27, 0.93, 0.06);
    foot(s, s * 0.1, 0, 0);
  }
  return Object.assign(G, {
    hand,
    foot,
    face,
    head,
    body,
    A,
    sit(h = 0.5) {
      body.position.y = h - 0.86;
      for (const s of [-1, 1]) foot(s, s * 0.12, -(h - 0.86), 0.47);
    },
  });
}
export function dripTex(c = "#1d4ed8") {
  return tex(
    192,
    224,
    (g) => {
      g.scale(4, 4);
      const p = new Path2D("M24 2c2.5 0 4 2 5.5 4.8C33.5 14.5 44 22 44 35a20 19 0 0 1-40 0C4 22 14.5 14.5 18.5 6.8 20 4 21.5 2 24 2z");
      g.fillStyle = c;
      g.fill(p);
      g.fillStyle = c === "#fff" ? "#1d4ed8" : "#fff";
      g.beginPath();
      g.ellipse(24, 36, 14, 11.5, 0, 0, 7);
      g.fill();
      g.fillStyle = c === "#fff" ? "#fff" : "#111318";
      for (const x of [18, 30]) {
        g.beginPath();
        g.arc(x, 33, 2.6, 0, 7);
        g.fill();
      }
      g.strokeStyle = g.fillStyle;
      g.lineWidth = 2.6;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(21, 39);
      g.quadraticCurveTo(24, 42, 27, 39);
      g.stroke();
    },
    false,
  );
}
/** ตัวหยด 3 มิติ จากเส้นโลโก้เดียวกัน */
export function drip() {
  const G = new T.Group(),
    pr = [
      [0, 54],
      [6, 53.6],
      [12, 51.2],
      [17, 46.4],
      [19.6, 40.5],
      [20, 35],
      [18.8, 29],
      [16, 23.5],
      [12.5, 18.5],
      [9, 13.4],
      [6.6, 9.2],
      [5, 5.8],
      [3.4, 3.4],
      [1.8, 2.3],
      [0, 2],
    ].map(([x, y]) => V(x / 40, (54 - y) / 40, 0));
  const c = new T.CatmullRomCurve3(pr).getPoints(70).map((p) => new T.Vector2(Math.max(0, p.x), p.y));
  mesh(new T.LatheGeometry(c, 128), new T.MeshPhysicalMaterial({ color: "#1d4ed8", roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12 }), null, G);
  const f = new T.Group();
  G.add(f);
  const W = new T.MeshPhysicalMaterial({ color: "#fff", roughness: 0.35, clearcoat: 0.5 }),
    K = new T.MeshPhysicalMaterial({ color: "#0c0e14", roughness: 0.15, clearcoat: 1 }),
    P = M("#ff9db8");
  sph(0.36, W, [0, 0.45, 0.27], f, [0.98, 0.8, 0.7], 96);
  const on = (x, y) => {
    const a = x / (0.36 * 0.98),
      b = (y - 0.45) / (0.36 * 0.8);
    return 0.27 + 0.36 * 0.7 * Math.sqrt(Math.max(0.05, 1 - a * a - b * b));
  };
  const eyes = [-1, 1].map((s) => {
    const g = new T.Group();
    g.position.set(s * 0.14, 0.52, on(0.14, 0.52));
    f.add(g);
    sph(0.05, K, [0, 0, 0], g, [1, 1.15, 0.5], 18);
    sph(0.015, new T.MeshBasicMaterial({ color: "#fff" }), [0.016, 0.022, 0.025], g, null, 8);
    return g;
  });
  for (const s of [-1, 1]) sph(0.05, P, [s * 0.235, 0.4, on(0.235, 0.4) - 0.005], f, [1, 0.8, 0.35], 14);
  const mo = sph(0.06, M("#5b1523"), [0, 0.36, on(0, 0.36) - 0.012], f, [1, 0.8, 0.35], 18);
  const grin = mesh(new T.TorusGeometry(0.046, 0.0105, 8, 24, Math.PI), K, [0, 0.385, on(0, 0.36) + 0.004], f, [0, 0, Math.PI]);
  const br = [-1, 1].map((s) => {
    const b = mesh(new T.CapsuleGeometry(0.012, 0.07, 4, 8), K, [s * 0.14, 0.64, on(0.14, 0.64) + 0.006], f, [0, 0, Math.PI / 2]);
    return b;
  });
  return Object.assign(G, {
    set({ mouth = 0.3, worry = 0, blink = 0, wide = 1, look = 0 } = {}) {
      // ไม่พูดและไม่กังวล = ยิ้มปิดปาก
      grin.visible = mouth < 0.06 && !worry;
      mo.visible = !grin.visible;
      mo.scale.set(0.95 * wide, 0.2 + mouth * 1.15, 0.35);
      eyes.forEach((e) => {
        e.scale.y = blink ? 0.12 : 1;
        e.children[0].position.x = look * 0.012;
      });
      br.forEach((b, i) => {
        const s = i ? 1 : -1;
        b.rotation.z = Math.PI / 2 + s * -0.38 * worry;
        b.position.y = 0.635 + Math.abs(worry) * 0.012;
      });
    },
  });
}
const layer = (n) => {
  const t = tex(
    4,
    256,
    (g) => {
      for (let y = 0; y < 256; y += 8) {
        const r = g.createLinearGradient(0, y, 0, y + 8);
        r.addColorStop(0, "#555");
        r.addColorStop(0.5, "#fff");
        r.addColorStop(1, "#555");
        g.fillStyle = r;
        g.fillRect(0, y, 4, 8);
      }
    },
    false,
  );
  t.repeat.set(1, n);
  t.colorSpace = "";
  return t;
};
export const PLA = (c, n = 1.4, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4, bumpMap: layer(n), bumpScale: 0.5, ...o });
/** ฟิกเกอร์ออกแบบเอง: กระต่ายนักบินอวกาศ */
export function rabbit(main = "#f3f5fa", acc = "#1d4ed8") {
  const G = new T.Group(),
    w = PLA(main),
    a = PLA(acc),
    d = PLA("#20263a"),
    pk = PLA("#ffb3c6"),
    fur = PLA("#fffaf2");
  cyl(0.34, 0.38, 0.09, d, [0, 0.045, 0], G, null, 40);
  cyl(0.3, 0.33, 0.05, PLA("#aeb7cc"), [0, 0.11, 0], G, null, 40);
  for (const [x, z, r] of [
    [0.2, 0.12, 0.05],
    [-0.2, 0.16, 0.04],
    [0.05, 0.25, 0.03],
  ])
    mesh(new T.TorusGeometry(r, 0.012, 8, 18), PLA("#8f9ab5"), [x, 0.136, z], G, [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    sph(0.095, a, [s * 0.105, 0.19, 0.045], G, [1, 0.78, 1.35]);
    cyl(0.078, 0.085, 0.14, w, [s * 0.1, 0.28, 0], G, null, 20);
    mesh(new T.TorusGeometry(0.082, 0.016, 8, 22), a, [s * 0.1, 0.245, 0], G, [Math.PI / 2, 0, 0]);
  }
  sph(0.2, w, [0, 0.46, 0], G, [1, 1.05, 0.86], 36);
  mesh(new T.TorusGeometry(0.187, 0.02, 8, 36), a, [0, 0.38, 0], G, [Math.PI / 2, 0, 0]).scale.y = 0.88;
  rbox(0.17, 0.12, 0.05, 0.02, d, [0, 0.49, 0.165], G, [-0.08, 0, 0]);
  for (let i = 0; i < 3; i++) sph(0.014, PLA(["#ff5a5f", "#ffd166", "#4ade80"][i]), [-0.045 + i * 0.045, 0.505, 0.195], G, null, 12);
  rbox(0.24, 0.27, 0.12, 0.04, a, [0, 0.5, -0.19], G);
  const arm = (s, p) => {
    const c = new T.CatmullRomCurve3(p.map((q) => V(...q)));
    mesh(new T.TubeGeometry(c, 16, 0.06, 14), w, null, G);
    const e = p.at(-1);
    mesh(new T.TorusGeometry(0.058, 0.014, 8, 20), a, p.at(-1), G);
    sph(0.068, a, e, G);
  };
  arm(-1, [
    [-0.16, 0.56, 0],
    [-0.28, 0.52, 0.04],
    [-0.27, 0.4, 0.14],
  ]);
  arm(1, [
    [0.16, 0.57, 0],
    [0.3, 0.6, 0.04],
    [0.34, 0.78, 0.08],
  ]);
  mesh(new T.TorusGeometry(0.16, 0.032, 10, 36), a, [0, 0.655, 0], G, [Math.PI / 2, 0, 0]);
  const h = new T.Group();
  h.position.set(0, 0.86, 0);
  G.add(h);
  sph(0.2, fur, [0, 0, 0], h, [1.02, 0.94, 0.92], 36);
  sph(0.075, fur, [-0.045, -0.06, 0.16], h, [1, 0.8, 0.7]);
  sph(0.075, fur, [0.045, -0.06, 0.16], h, [1, 0.8, 0.7]);
  sph(0.022, pk, [0, -0.022, 0.222], h, [1.25, 0.85, 0.8], 14);
  const k = new T.MeshPhysicalMaterial({ color: "#0c0e14", roughness: 0.1, clearcoat: 1 });
  for (const s of [-1, 1]) {
    sph(0.031, k, [s * 0.088, 0.022, 0.168], h, [1, 1.2, 0.6], 16);
    sph(0.009, new T.MeshBasicMaterial({ color: "#fff" }), [s * 0.088 + 0.009, 0.036, 0.187], h, null, 8);
    sph(0.03, pk, [s * 0.135, -0.045, 0.142], h, [1, 0.7, 0.4], 12);
    const e = new T.Group();
    e.position.set(s * 0.085, 0.215, -0.02);
    e.rotation.z = s * -0.16;
    if (s > 0) e.rotation.x = 0.12;
    h.add(e);
    sph(0.062, fur, [0, 0.15, 0], e, [0.85, 2.7, 0.6], 24);
    sph(0.04, pk, [0, 0.15, 0.022], e, [0.75, 2.9, 0.5], 20);
  }
  const glass = mesh(
    new T.SphereGeometry(0.268, 40, 28),
    new T.MeshPhysicalMaterial({ color: "#cfe0ff", roughness: 0.03, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false }),
    [0, 0, 0],
    h,
  );
  glass.castShadow = false;
  return G;
}
/** โคมบิดเกลียว พิมพ์ 3D */
export function lamp(on = 1) {
  const G = new T.Group(),
    N = 160,
    H = 90,
    p = [],
    ix = [];
  for (let j = 0; j <= H; j++)
    for (let i = 0; i <= N; i++) {
      const v = j / H,
        a = (i / N) * Math.PI * 2,
        r = (0.17 + 0.075 * Math.sin(v * Math.PI * 1.02 + 0.35)) * (1 + 0.085 * Math.cos(9 * a + v * 4.4));
      p.push(r * Math.cos(a), v * 0.62, r * Math.sin(a));
    }
  for (let j = 0; j < H; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i,
        b = a + N + 1;
      ix.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  mesh(g, new T.MeshPhysicalMaterial({ color: "#ffcf8a", emissive: "#ff9a3d", emissiveIntensity: 0.75 * on, roughness: 0.5, side: 2 }), [0, 0.07, 0], G);
  cyl(0.17, 0.19, 0.07, PLA("#20263a"), [0, 0.035, 0], G, null, 40);
  return G;
}
/** ลายเสื้อออกแบบเอง */
const art = (g, x, y, s, ink, hi, bg) => {
  g.save();
  g.translate(x, y);
  g.scale(s * 0.8, s);
  g.fillStyle = hi;
  g.beginPath();
  g.arc(0, -10, 120, 0, 7);
  g.fill();
  g.save();
  g.beginPath();
  g.arc(0, -10, 120, 0, 7);
  g.clip();
  g.fillStyle = ink;
  for (let i = 0; i < 6; i++) g.fillRect(-130, 30 + i * 17, 260, 4 + i * 2.3);
  g.restore();
  g.fillStyle = ink;
  for (const q of [-1, 1]) {
    g.save();
    g.translate(q * 27, -92);
    g.rotate(q * 0.17);
    g.beginPath();
    g.ellipse(0, 0, 17, 56, 0, 0, 7);
    g.fill();
    g.restore();
  }
  g.beginPath();
  g.ellipse(0, -14, 62, 54, 0, 0, 7);
  g.fill();
  g.fillStyle = bg;
  for (const q of [-1, 1]) {
    g.beginPath();
    g.ellipse(q * 23, -20, 8, 11, 0, 0, 7);
    g.fill();
  }
  g.beginPath();
  g.ellipse(0, 0, 8, 5, 0, 0, 7);
  g.fill();
  g.fillStyle = ink;
  g.font = "700 40px Kodchasan";
  g.textAlign = "center";
  g.fillText("MOON HOP", 0, 178);
  g.restore();
};
/** ลายสกรีนที่ใช้แทนลายเดิมของเสื้อทุกตัวในฉาก ตั้งก่อนสร้างฉากแล้วตั้งกลับเป็น null */
let sceneArt = null;
export const setSceneArt = (a) => {
  sceneArt = a;
};
export function tee(col = "#f7f8fb", ink = "#1d4ed8", hi = "#ffd166", opt = {}) {
  const print = opt.art || sceneArt,
    G = new T.Group(),
    t = tex(
      2048,
      1024,
      (g, w, h) => {
        g.fillStyle = col;
        g.fillRect(0, 0, w, h);
        g.globalAlpha = 0.05;
        for (let i = 0; i < 9000; i++) {
          g.fillStyle = rnd() > 0.5 ? "#000" : "#fff";
          g.fillRect(rnd() * w, rnd() * h, 2, 5);
        }
        g.globalAlpha = 1;
        (print || art)(g, w * 0.25, h * 0.44, 1.18, ink, hi, col);
        g.strokeStyle = "rgba(0,0,0,.2)";
        g.setLineDash([7, 5]);
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(0, h - 26);
        g.lineTo(w, h - 26);
        g.stroke();
      },
      false,
    );
  const m = new T.MeshStandardMaterial({ map: t, roughness: 0.92, side: 2 }),
    sm = new T.MeshStandardMaterial({ color: col, roughness: 0.92, side: 2 });
  const n = (a, y) => 0.006 * Math.sin(5 * a + 9 * y) + 0.0045 * Math.sin(11 * a - 17 * y + 1) + 0.004 * Math.sin(3 * a + 23 * y);
  const surf = (N, H, f, mt, across) => {
    const p = [],
      u = [],
      ix = [];
    for (let j = 0; j <= H; j++)
      for (let i = 0; i <= N; i++) {
        const q = f(i / N, j / H);
        p.push(...q);
        u.push(across ? across(i / N) : 1 - i / N, j / H);
      }
    for (let j = 0; j < H; j++)
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i,
          b = a + N + 1;
        ix.push(a, b, a + 1, b, b + 1, a + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(u, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const o = mesh(g, mt, null, G);
    return o;
  };
  const S = T.MathUtils.smoothstep;
  surf(
    120,
    70,
    (u, v) => {
      const a = -(u * Math.PI * 2) + Math.PI,
        y = v < 0.8 ? (v / 0.8) * 0.52 : 0.52 + ((v - 0.8) / 0.2) * 0.12,
        k = v < 0.8 ? 0 : (v - 0.8) / 0.2,
        w = T.MathUtils.lerp(0.262 - 0.012 * S(v, 0.1, 0.6) + 0.008 * S(v, 0.55, 0.8), 0.088, Math.pow(k, 1.55)),
        d = T.MathUtils.lerp(0.125 + 0.02 * (1 - v), 0.082, k * k),
        fl = (1 - k) * (1.25 - v * 0.5),
        c = Math.cos(a),
        s = Math.sin(a),
        e = 0.82;
      const X = Math.sign(c) * Math.pow(Math.abs(c), e) * w,
        Z = Math.sign(s) * Math.pow(Math.abs(s), e) * d,
        r = 1 + n(a, y) * fl * 5;
      return [X * r, y - (s < 0 ? 0.03 : 0) * k * k, -Z * r];
    },
    m,
    // ลายที่ส่งมาเองแปะแบบตรง ๆ จากด้านหน้า โลโก้จึงไม่ยืด
    print &&
      ((u) => {
        const c = Math.cos(Math.PI - u * Math.PI * 2),
          x = 0.25 * Math.sign(c) * Math.pow(Math.abs(c), 0.82);
        return u >= 0.5 ? 0.25 + x : 0.75 - x;
      }),
  );
  for (const s of [-1, 1]) {
    const A = V(s * 0.15, 0.512, 0),
      B = V(s * 0.372, 0.362, 0),
      d = B.clone().sub(A).normalize(),
      q = V(-d.y, d.x, 0);
    surf(
      40,
      18,
      (u, v) => {
        const a = u * Math.PI * 2,
          c = A.clone().lerp(B, v),
          r1 = 0.083 + 0.016 * v,
          r2 = 0.09 + 0.004 * v,
          k = 1 + n(a * 1.2, v * 0.5 + s) * 4.5 * v;
        return [c.x + q.x * Math.cos(a) * r1 * k, c.y + q.y * Math.cos(a) * r1 * k, Math.sin(a) * r2 * k];
      },
      sm,
    );
  }
  const cv = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    cv.push(V(0.09 * Math.cos(a), 0.642 - (Math.sin(a) > 0 ? 0.03 * Math.sin(a) : 0) - 0.004, 0.084 * Math.sin(a)));
  }
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cv, true), 64, 0.011, 8, true), sm, null, G);
  if (opt.hanger) {
    const hm = M("#b98a5a", { roughness: 0.5 }),
      mt = M("#c9d0dc", { metalness: 0.9, roughness: 0.25 });
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(-0.2, 0.57, 0), V(-0.1, 0.64, 0), V(0, 0.675, 0), V(0.1, 0.64, 0), V(0.2, 0.57, 0)]), 30, 0.012, 8), hm, null, G);
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0, 0.675, 0), V(0, 0.74, 0), V(0.035, 0.775, 0), V(0, 0.81, 0), V(-0.035, 0.785, 0)]), 24, 0.0045, 6), mt, null, G);
  }
  return G;
}
export function printer(item, o = {}) {
  const G = new T.Group(),
    f = M("#20242f", { roughness: 0.45, metalness: 0.3 }),
    a = M("#aab3c5", { metalness: 0.7, roughness: 0.3 });
  rbox(0.52, 0.12, 0.5, 0.02, f, [0, 0.06, 0], G);
  for (const s of [-1, 1]) {
    rbox(0.045, 0.62, 0.05, 0.01, f, [s * 0.235, 0.42, -0.12], G);
    cyl(0.008, 0.008, 0.56, a, [s * 0.19, 0.42, -0.12], G, null, 8);
  }
  rbox(0.52, 0.055, 0.07, 0.015, f, [0, 0.74, -0.12], G);
  box(0.38, 0.015, 0.38, M("#2f3546", { roughness: 0.6 }), [0, 0.15, 0], G);
  const x = rbox(0.46, 0.04, 0.045, 0.01, a, [0, 0.6, -0.09], G),
    n = new T.Group();
  n.position.set(0, 0.6, -0.04);
  G.add(n);
  rbox(0.09, 0.11, 0.08, 0.015, M("#1d4ed8", { roughness: 0.4 }), [0, 0, 0], n);
  mesh(new T.ConeGeometry(0.018, 0.04, 10), M("#d8a24a", { metalness: 0.9, roughness: 0.3 }), [0, -0.075, 0], n, [Math.PI, 0, 0]);
  mesh(new T.PlaneGeometry(0.15, 0.07), new T.MeshBasicMaterial({ color: o.on ? "#8fd0ff" : "#252b38" }), [0.12, 0.062, 0.2515], G);
  mesh(new T.CircleGeometry(0.009, 10), new T.MeshBasicMaterial({ color: o.on ? "#4ade80" : "#ff5a4f" }), [-0.19, 0.062, 0.252], G);
  const sp = new T.Group();
  sp.position.set(-0.1, 0.9, -0.12);
  G.add(sp);
  mesh(new T.CylinderGeometry(0.085, 0.085, 0.05, 24), M(o.spool || "#1d4ed8"), null, sp, [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) mesh(new T.CylinderGeometry(0.04, 0.04, 0.008, 24), M("#20263a"), [0, 0, s * 0.03], sp, [Math.PI / 2, 0, 0]);
  if (item) {
    item.position.set(0, 0.16, 0);
    G.add(item);
  }
  return Object.assign(G, {
    nozzle(xx, y) {
      n.position.set(xx, y, -0.02);
      x.position.y = y;
      sp.rotation.z = xx * 3;
    },
  });
}
export const cardTex = (() => {
  let t;
  return () =>
    (t ||= noisy("#c39a68", 22, 64, (g, w, h) => {
      g.fillStyle = "rgba(235,215,170,.75)";
      g.fillRect(w * 0.42, 0, w * 0.16, h);
    }));
})();
export const carton = (s = 0.36, p, par, r = 0) => {
  const b = box(s, s * 0.78, s, new T.MeshStandardMaterial({ map: cardTex(), roughness: 0.95 }), p, par, [0, r, 0]);
  b.position.y += s * 0.39;
  mesh(new T.PlaneGeometry(s * 0.3, s * 0.34), new T.MeshStandardMaterial({ map: dripTex(), transparent: true }), [s * 0.27, -s * 0.12, s * 0.503], b);
  return b;
};
export const sign = (txt, w, h, o = {}) => {
  const t = tex(
    1024,
    Math.round((1024 * h) / w),
    (g, W, H) => {
      g.fillStyle = o.bg || "#1d4ed8";
      g.fillRect(0, 0, W, H);
      g.fillStyle = o.fg || "#fff";
      g.textAlign = o.align || "center";
      g.textBaseline = "middle";
      const L = txt.split("\n");
      L.forEach((s, i) => {
        g.font = `700 ${o.size || (H * 0.5) / L.length}px Kodchasan`;
        g.fillText(s, o.align === "left" ? 70 : W / 2, ((H * (i + 0.5)) / L.length) * (o.sp || 1) + (o.dy || 0));
      });
    },
    false,
  );
  return new T.Mesh(new T.PlaneGeometry(w, h), o.lit ? new T.MeshStandardMaterial({ map: t, roughness: 0.8, side: 2 }) : new T.MeshBasicMaterial({ map: t, color: o.dim || "#fff" }));
};
export function phone(o = "#dfe9ff") {
  const G = new T.Group();
  rbox(0.085, 0.17, 0.011, 0.005, M("#10131b", { roughness: 0.25 }), null, G);
  const s = mesh(new T.PlaneGeometry(0.076, 0.158), new T.MeshBasicMaterial({ color: o }), [0, 0, 0.0062], G);
  return Object.assign(G, { screen: s });
}
export function room(sc, o = {}) {
  const w = o.w || 6,
    d = o.d || 5,
    h = o.h || 3;
  const ft = noisy(o.floor || "#6d5a48", 26, 128, (g, W, H) => {
    g.strokeStyle = "rgba(0,0,0,.35)";
    g.lineWidth = 2;
    if (o.tile) {
      for (let i = 0; i <= 4; i++) {
        g.strokeRect(i * 32, -2, 32, H + 4);
        g.strokeRect(-2, i * 32, W + 4, 32);
      }
    } else
      for (let i = 0; i < 8; i++) {
        g.strokeRect(-4, i * 16, W + 8, 16);
        g.beginPath();
        g.moveTo((i * 47) % 128, i * 16);
        g.lineTo((i * 47) % 128, i * 16 + 16);
        g.stroke();
      }
  });
  ft.repeat.set(w / 1.6, d / 1.6);
  const wt = noisy(o.wall || "#7f8aa8", 12, 128, (g, W, H) => {
    const r = g.createLinearGradient(0, 0, 0, H);
    r.addColorStop(0, "rgba(0,0,0,.18)");
    r.addColorStop(0.4, "rgba(0,0,0,0)");
    r.addColorStop(1, "rgba(0,0,0,.28)");
    g.fillStyle = r;
    g.fillRect(0, 0, W, H);
  });
  mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: ft, roughness: 0.75 }), [0, 0, 0], sc, [-Math.PI / 2, 0, 0]);
  const wm = new T.MeshStandardMaterial({ map: wt, roughness: 1 });
  mesh(new T.PlaneGeometry(w, h), wm, [0, h / 2, -d / 2], sc);
  mesh(new T.PlaneGeometry(d, h), wm, [-w / 2, h / 2, 0], sc, [0, Math.PI / 2, 0]);
  mesh(new T.PlaneGeometry(d, h), wm, [w / 2, h / 2, 0], sc, [0, -Math.PI / 2, 0]);
  mesh(new T.PlaneGeometry(w, d), M("#3b4052"), [0, h, 0], sc, [Math.PI / 2, 0, 0]);
  box(w, 0.1, 0.03, M(o.skirt || "#e6e9f1"), [0, 0.05, -d / 2 + 0.015], sc);
}
export function desk(w = 1.5, d = 0.7, h = 0.74, c = "#a77b52") {
  const G = new T.Group(),
    m = new T.MeshStandardMaterial({
      map: noisy(c, 20, 64, (g, W) => {
        g.strokeStyle = "rgba(60,30,10,.25)";
        for (let i = 0; i < 8; i++) {
          g.beginPath();
          g.moveTo(0, i * 8 + 3);
          g.lineTo(W, i * 8 + 1);
          g.stroke();
        }
      }),
      roughness: 0.6,
    });
  box(w, 0.05, d, m, [0, h - 0.025, 0], G);
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(0.05, h - 0.05, 0.05, M("#2a2f3d"), [x * (w / 2 - 0.06), (h - 0.05) / 2, z * (d / 2 - 0.06)], G);
  return G;
}
export function shelf(w = 1.6, n = 4, h = 1.9) {
  const G = new T.Group(),
    m = M("#39405a", { roughness: 0.6 });
  for (const s of [-1, 1]) box(0.04, h, 0.36, m, [(s * w) / 2, h / 2, 0], G);
  for (let i = 0; i < n; i++) box(w, 0.03, 0.36, m, [0, 0.15 + (i * (h - 0.2)) / (n - 1), 0], G);
  G.y = (i) => 0.165 + (i * (h - 0.2)) / (n - 1);
  return G;
}
export const spool = (c, p, par) => {
  const g = new T.Group();
  g.position.set(...p);
  par.add(g);
  cyl(0.118, 0.118, 0.07, M(c, { roughness: 0.45 }), [0, 0, 0], g, [Math.PI / 2, 0, 0], 24);
  for (const s of [-1, 1]) cyl(0.045, 0.045, 0.008, M("#20263a"), [0, 0, s * 0.036], g, [Math.PI / 2, 0, 0], 20);
  return g;
};
export const lt = (sc, c, i, p, o = {}) => {
  const l = o.to ? new T.SpotLight(c, i, o.dist || 12, o.a || 0.7, o.pen ?? 0.6, 1.6) : new T.PointLight(c, i, o.dist || 8, 1.6);
  l.position.set(...p);
  if (o.to) {
    l.target.position.set(...o.to);
    sc.add(l.target);
  }
  if (o.sh !== false) {
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0012;
    l.shadow.normalBias = 0.02;
    l.shadow.radius = 3;
  }
  sc.add(l);
  return l;
};

// ฉาก 3 มิติของวิดีโอ Story: u(q, m, C) ขยับตามวินาที q, ความดังเสียง m, เวลาของคำ C และ cams คือมุมกล้องที่ตัดตามคำ
import { T, V, person, drip, rabbit, lamp, tee, printer, carton, sign, phone, dripTex, room, desk, shelf, spool, lt, box, rbox, cyl, sph, mesh, M, noisy, rnd, tex } from "./kit.js";
const s = Math.sin,
  PI = Math.PI,
  cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  ease = (x) => {
    x = cl(x);
    return x * x * (3 - 2 * x);
  };
export const DES = { skin: "#e8b48e", hair: "#2b1c17", top: "#5b6fb8", pants: "#2a2f42", glasses: 1, bun: 1 },
  BUY = { skin: "#d9a077", hair: "#15171f", top: "#e9b949", pants: "#33405f", shoe: "#fff" },
  STAFF = { skin: "#c98d63", hair: "#1c1512", top: "#eef1f7", cap: "#1d4ed8", apron: "#1d4ed8", pants: "#252b3c" },
  STAFF2 = { skin: "#f0c09a", hair: "#3a2417", top: "#262c3c", cap: "#111827", apron: "#8f98ab", pants: "#252b3c" },
  CAFE = { skin: "#dca57c", hair: "#4a2c1c", top: "#f5efe6", apron: "#6b4632", logo: false, long: 1 };
const N = (bg, fog = 0.09, amb = 0.35, sky = "#8fa8ff", gr = "#2a2030") => {
  const c = new T.Scene();
  c.background = new T.Color(bg);
  c.fog = new T.FogExp2(bg, fog);
  c.add(new T.HemisphereLight(sky, gr, amb));
  return c;
};
/** กะพริบตาครั้งแรกที่ a แล้วซ้ำทุก 2.7 วินาที */
const bl = (q, a) => (q - a + 27) % 2.7 < 0.13;
const win = (sc, p, r) => {
  const g = new T.Group();
  g.position.set(...p);
  if (r) g.rotation.y = r;
  sc.add(g);
  const t = tex(128, 96, (c, w, h) => {
    const q = c.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, "#0b1436");
    q.addColorStop(1, "#2c4a94");
    c.fillStyle = q;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff";
    for (let i = 0; i < 26; i++) c.fillRect(rnd() * w, rnd() * 50, 1, 1);
    c.fillStyle = "#070b1c";
    for (let i = 0; i < 9; i++) {
      const H = 18 + rnd() * 34;
      c.fillRect(i * 15, h - H, 14, H);
      c.fillStyle = "#ffd27a";
      for (let k = 0; k < 4; k++) c.fillRect(i * 15 + 2 + rnd() * 9, h - H + 4 + rnd() * (H - 6), 2, 2);
      c.fillStyle = "#070b1c";
    }
    c.fillStyle = "#f4f0da";
    c.beginPath();
    c.arc(96, 22, 9, 0, 7);
    c.fill();
  });
  mesh(new T.PlaneGeometry(1.3, 0.98), new T.MeshBasicMaterial({ map: t }), null, g);
  const f = M("#dfe4ee");
  for (const y of [-0.5, 0, 0.5]) box(1.38, 0.04, 0.05, f, [0, y, 0], g);
  for (const x of [-0.67, 0, 0.67]) box(0.04, 1.02, 0.05, f, [x, 0, 0], g);
};
const quote = (w = 0.3, days = 21) => {
  const t = tex(
    384,
    512,
    (g) => {
      g.fillStyle = "#fff";
      g.fillRect(0, 0, 384, 512);
      g.fillStyle = "#1d4ed8";
      g.fillRect(0, 0, 384, 92);
      g.fillStyle = "#fff";
      g.font = "700 42px Kodchasan";
      g.fillText("ใบเสนอราคา", 34, 62);
      g.fillStyle = "#111318";
      g.font = '600 40px "IBM Plex Sans Thai"';
      [
        ["ต่อชิ้น", "฿250"],
        ["ขั้นต่ำ", "50 ชิ้น"],
        ["ผลิต", `${days} วัน`],
      ].forEach(([a, b], i) => {
        g.fillStyle = "#565d6d";
        g.fillText(a, 34, 170 + i * 86);
        g.fillStyle = "#111318";
        g.textAlign = "right";
        g.fillText(b, 350, 170 + i * 86);
        g.textAlign = "left";
        g.fillStyle = "#e3e8f2";
        g.fillRect(34, 194 + i * 86, 316, 3);
      });
      g.fillStyle = "#1d4ed8";
      g.beginPath();
      g.roundRect(34, 420, 316, 58, 29);
      g.fill();
      g.fillStyle = "#fff";
      g.font = "700 28px Kodchasan";
      g.textAlign = "center";
      g.fillText("ยื่นให้ดีไซเนอร์", 192, 459);
    },
    false,
  );
  const m = mesh(new T.PlaneGeometry(w, (w * 4) / 3), new T.MeshStandardMaterial({ map: t, side: 2, roughness: 0.7, emissive: "#fff", emissiveMap: t, emissiveIntensity: 0.02 }));
  return m;
};
const spools = ["#1d4ed8", "#ff7a6b", "#ffd166", "#4ade80", "#f3f5fa", "#a78bfa", "#20263a", "#ff9db8"];
const shopBack = (sc, z = -2.2, on = 1, name = "LayerLab") => {
  const h = shelf(2.2, 4, 2);
  h.position.set(-1.5, 0, z);
  sc.add(h);
  for (let r = 1; r < 4; r++) for (let i = 0; i < 7; i++) spool(spools[(i * 3 + r) % 8], [-0.9 + i * 0.3, h.y(r) + 0.125, 0.02], h);
  const g = sign(name, 1.5, 0.42, { dim: on ? "#fff" : "#5a6172" });
  g.position.set(1.3, 2.32, z - 0.27);
  sc.add(g);
  const q = sign("พิมพ์ 3D  •  สกรีนเสื้อ", 1.5, 0.2, { bg: "#eef2ff", fg: "#1d4ed8", dim: on ? "#fff" : "#5a6172", size: 78 });
  q.position.set(1.3, 1.99, z - 0.27);
  sc.add(q);
};
const rack = (cols) => {
  const G = new T.Group(),
    m = M("#c9d0dc", { metalness: 0.9, roughness: 0.25 });
  cyl(0.015, 0.015, 1.9, m, [0, 1.62, 0], G, [0, 0, PI / 2], 10);
  for (const x of [-0.92, 0.92]) {
    cyl(0.015, 0.015, 1.62, m, [x, 0.81, 0], G, null, 10);
    box(0.04, 0.03, 0.5, m, [x, 0.015, 0], G);
  }
  cols.forEach((c, i) => {
    const t = tee(...c, { hanger: 1 });
    t.position.set(-0.62 + (i * 1.24) / (cols.length - 1 || 1), 0.83, 0);
    G.add(t);
  });
  return G;
};
export const TEES = [
  ["#f7f8fb", "#1d4ed8", "#ffd166"],
  ["#15181f", "#f4f6fb", "#3b6bff"],
  ["#1d4ed8", "#ffffff", "#9db8ff"],
];
const plinth = (sc, x, z, h = 0.8, r = 0.4) => {
  cyl(r, r + 0.02, h, M("#eef1f8", { roughness: 0.5 }), [x, h / 2, z], sc, null, 48);
  mesh(new T.TorusGeometry(r, 0.012, 8, 64), new T.MeshBasicMaterial({ color: "#5b8cff" }), [x, h, z], sc, [PI / 2, 0, 0]);
};
export const S = {
  // 1 ห้องดีไซเนอร์ตอนดึก
  s01() {
    const c = N("#070b18", 0.1, 0.32);
    room(c, { wall: "#4c5678", floor: "#5a4636" });
    win(c, [-1.25, 1.75, -2.47]);
    const d = desk(1.9, 0.8);
    d.position.set(0.1, 0, -0.55);
    c.add(d);
    const p = person(DES);
    p.position.set(-0.42, 0, -1.2);
    p.sit(0.52);
    c.add(p);
    rbox(0.5, 0.08, 0.46, 0.03, M("#2b3145"), [-0.42, 0.44, -1.2], c);
    rbox(0.48, 0.6, 0.06, 0.03, M("#2b3145"), [-0.42, 0.86, -1.45], c);
    rbox(0.52, 0.02, 0.34, 0.008, M("#aab3c5", { metalness: 0.6, roughness: 0.3 }), [-0.42, 0.75, -0.62], c);
    rbox(0.52, 0.34, 0.014, 0.006, M("#aab3c5", { metalness: 0.6, roughness: 0.3 }), [-0.42, 0.9, -0.42], c, [0.28, 0, 0]);
    mesh(new T.PlaneGeometry(0.075, 0.088), new T.MeshBasicMaterial({ map: dripTex("#fff"), transparent: true }), [-0.42, 0.9, -0.405], c, [0.28, 0, 0]);
    const r = rabbit();
    r.scale.setScalar(0.42);
    r.position.set(0.38, 0.74, -0.42);
    r.rotation.y = -0.35;
    c.add(r);
    const l = lamp(3.2);
    l.scale.setScalar(0.62);
    l.position.set(0.86, 0.74, -0.68);
    c.add(l);
    const k = drip();
    k.scale.setScalar(0.27);
    k.position.set(0.02, 0.74, -0.28);
    c.add(k);
    const t = tee(...TEES[0], { hanger: 1 });
    t.position.set(1.0, 1.3, -2.36);
    c.add(t);
    lt(c, "#ffb765", 7, [0.86, 1.05, -0.6], { dist: 7 });
    lt(c, "#7fa8ff", 2.4, [-0.42, 1.02, -0.62], { sh: false, dist: 3 });
    lt(c, "#6f93ff", 14, [-2.4, 2.4, 1.8], { to: [0, 0.8, -0.7], a: 0.6 });
    return {
      c,
      k,
      cams: (C) => [
        [0, [0.55, 1.28, 1.05], [0.06, 1.02, -0.7], 40],
        [C(2.1), [0.42, 1.06, 0.5], [0.14, 0.95, -0.5], 36],
      ],
      u(q, m) {
        p.face({ worry: 1, look: 0.8, lookY: 0.6, mouth: "flat", blink: bl(q, 2.3) });
        p.head.rotation.set(0.22, 0.35 + s(q) * 0.05, 0.05);
        p.hand(-1, -0.07, 1.43, 0.17, V(-1, -0.7, 0.3));
        p.hand(1, 0.17, 1.13, 0.46);
        k.rotation.set(-0.12, 0.25 + s(q * 1.2) * 0.2, s(q * 2) * 0.05);
        k.set({ mouth: m, worry: 0.8, wide: 0.8 });
        k.scale.set(0.27, 0.27 * (1 + 0.03 * s(q * 9)), 0.27);
      },
    };
  },
  // 3 คนซื้อหน้าร้านตอนกลางคืน
  s03() {
    const c = N("#060a16", 0.11, 0.3);
    mesh(
      new T.PlaneGeometry(14, 10),
      new T.MeshStandardMaterial({
        map: (() => {
          const t = noisy("#343a4c", 26, 64);
          t.repeat.set(8, 6);
          return t;
        })(),
        roughness: 0.35,
      }),
      [0, 0, 0],
      c,
      [-PI / 2, 0, 0],
    );
    box(9, 3.2, 0.2, new T.MeshStandardMaterial({ map: noisy("#4a5472", 14, 64) }), [0, 1.6, -2], c);
    const g = new T.Group();
    g.position.set(0.95, 1.25, -1.88);
    c.add(g);
    mesh(new T.PlaneGeometry(2.1, 1.7), new T.MeshBasicMaterial({ color: "#e6efff", toneMapped: false, fog: false }), null, g);
    const f = M("#1f2536");
    for (const x of [-1.08, 1.08]) box(0.08, 1.86, 0.12, f, [x, 0, 0.05], g);
    for (const y of [-0.9, 0.9]) box(2.24, 0.08, 0.12, f, [0, y, 0.05], g);
    const sg = sign("ตัวอย่างสินค้า เร็ว ๆ นี้", 2.2, 0.3, { size: 80 });
    sg.position.set(0.95, 2.4, -1.85);
    c.add(sg);
    const gh = rabbit("#93a4c9", "#5d79c4");
    gh.scale.setScalar(0.75);
    gh.position.set(0.72, 0.5, -1.6);
    c.add(gh);
    const gt = tee("#a9b7d6", "#5d79c4", "#c3cde6");
    gt.position.set(1.4, 0.75, -1.65);
    c.add(gt);
    box(2, 0.5, 0.36, M("#dfe5f1"), [0.95, 0.25, -1.65], c);
    const p = person(BUY);
    p.position.set(-0.42, 0, -0.45);
    p.rotation.y = 0.5;
    c.add(p);
    const ph = phone("#bcd3ff");
    p.body.add(ph);
    ph.position.set(-0.03, 1.25, 0.43);
    ph.rotation.set(-0.55, PI, 0);
    plinth(c, 0.02, 0.1, 0.78, 0.2);
    const k = drip();
    k.scale.setScalar(0.38);
    c.add(k);
    lt(c, "#cfe0ff", 20, [0.9, 1.7, -0.9], { dist: 7, sh: false });
    lt(c, "#9cc0ff", 1.8, [-0.3, 1.38, 0.0], { sh: false, dist: 1.5 });
    lt(c, "#ffc27a", 42, [-2.2, 3.2, 1.6], { to: [-0.4, 0.8, -0.4], a: 0.5 });
    return {
      c,
      k,
      cams: (C) => [
        [0, [0.1, 1.45, 2.35], [0.3, 1.2, -0.8], 42],
        [C(3.62), [0.35, 1.35, 0.75], [0.95, 1.12, -1.7], 42],
      ],
      u(q, m) {
        p.face({ worry: 1, look: 0.1, lookY: 1, mouth: q % 1.6 < 0.8 ? "flat" : "open", blink: bl(q, 1.4) });
        p.head.rotation.set(0.3, 0, s(q) * 0.04);
        p.hand(-1, -0.08, 1.17, 0.33);
        p.hand(1, 0.03 + 0.03 * s(q * 5), 1.3 + 0.03 * s(q * 2.5), 0.44);
        k.position.set(0.02, 0.79 + Math.abs(s(q * 2.2)) * 0.05, 0.1);
        k.rotation.y = -0.35;
        k.rotation.z = s(q * 2) * 0.06;
        k.set({ mouth: m, worry: 1, wide: 0.9, look: -1 });
      },
    };
  },
  // 5 พนักงานร้าน เครื่องว่าง
  s05() {
    const c = N("#0a0f1e", 0.075, 0.42);
    room(c, { wall: "#6876a0", floor: "#4a5166", tile: 1 });
    shopBack(c, -2.2, 0);
    const d = desk(3.2, 0.7, 0.78, "#7d8aa8");
    d.position.set(0.3, 0, -1.35);
    c.add(d);
    for (let i = 0; i < 3; i++) {
      const r = printer(null, { spool: spools[i] });
      r.position.set(-0.75 + i * 1.05, 0.78, -1.4);
      c.add(r);
    }
    const b = desk(2.6, 0.6, 0.95, "#c9b08a");
    b.position.set(0, 0, 0.05);
    c.add(b);
    box(2.6, 0.88, 0.04, M("#1d4ed8", { roughness: 0.7 }), [0, 0.46, 0.33], c);
    const p = person(STAFF);
    p.position.set(-0.32, 0, -0.5);
    c.add(p);
    const k = drip();
    k.scale.setScalar(0.36);
    k.position.set(0.62, 0.95, 0.05);
    c.add(k);
    sph(0.05, M("#e2b64a", { metalness: 0.9, roughness: 0.2 }), [0.22, 0.955, 0.18], c, [1, 0.8, 1]);
    lt(c, "#ffd9a6", 30, [0.2, 2.75, 0.4], { to: [-0.1, 0.9, -0.6], a: 0.75 });
    lt(c, "#ffe2bd", 7, [-0.1, 1.7, 1.3], { sh: false, dist: 4 });
    lt(c, "#6f93ff", 20, [-2.6, 2.2, 1], { to: [0.4, 0.8, -1.4], a: 0.7 });
    return {
      c,
      k,
      cams: (C) => [
        [0, [0.3, 1.5, 1.95], [0.1, 1.3, -0.5], 44],
        [C(2.32), [0.75, 1.45, 0.1], [0.2, 1.12, -1.4], 46],
        [C(4.2), [0.2, 1.62, 0.95], [-0.2, 1.5, -0.5], 36],
      ],
      u(q, m) {
        p.face({ worry: 1, look: 0.9, mouth: "flat", blink: bl(q, 1.8) });
        p.head.rotation.set(0.1, 0.45, -0.16 + s(q) * 0.03);
        p.hand(1, 0.25, 1.6 + 0.012 * s(q * 9), 0.07, V(1, 0.1, 0.3));
        p.hand(-1, -0.3, 1.0, 0.5 + 0.0 * q);
        p.body.rotation.x = 0.12;
        k.rotation.set(0, -0.4 + s(q * 1.3) * 0.25, 0);
        k.set({ mouth: m, worry: 0.7, look: -1 });
      },
    };
  },
  // 7 ดีไซเนอร์โชว์แบบ
  s07() {
    const c = N("#13265e", 0.05, 0.75, "#bcd0ff", "#26345f");
    mesh(new T.CircleGeometry(7, 64), M("#29458f", { roughness: 0.4 }), null, c, [-PI / 2, 0, 0]);
    mesh(new T.CylinderGeometry(4.2, 4.2, 5, 64, 1, true), new T.MeshStandardMaterial({ color: "#24479e", side: 1, roughness: 1 }), [0, 2, 0], c);
    plinth(c, -0.95, 0.05, 0.78, 0.36);
    plinth(c, 0.95, 0.05, 0.62, 0.42);
    const r = rabbit();
    r.scale.setScalar(0.72);
    r.position.set(-0.95, 0.79, 0.05);
    c.add(r);
    const t = tee(...TEES[0]);
    t.scale.setScalar(1.3);
    t.position.set(0.95, 0.68, 0.05);
    c.add(t);
    const p = person({ ...DES, top: "#f2f4fa" });
    p.position.set(0, 0, -0.35);
    c.add(p);
    const k = drip();
    k.scale.setScalar(0.42);
    k.position.set(0.38, 0.42, 0.7);
    plinth(c, 0.38, 0.7, 0.41, 0.2);
    c.add(k);
    lt(c, "#fff1dc", 42, [1.6, 3.8, 3], { to: [0, 0.9, 0], a: 0.6 });
    lt(c, "#8fb0ff", 34, [-3, 3, -1.5], { to: [0, 1, 0], a: 0.8, sh: false });
    lt(c, "#fff", 14, [-1.2, 2.2, 2.2], { to: [-0.9, 1, 0], sh: false });
    return {
      c,
      k,
      cams: (C) => [
        [0, [0, 1.25, 3.5], [0, 0.9, 0], 38],
        [C(2.4), [-0.55, 1.35, 1.75], [-0.95, 1.24, 0.05], 38],
        [C(3.58), [0.6, 1.2, 1.75], [0.95, 1.08, 0.05], 38],
      ],
      u(q, m) {
        const a = ease(q * 1.4);
        p.face({ mouth: "smile", look: s(q) * 0.4, blink: bl(q, 2) });
        p.head.rotation.set(0, s(q * 1.1) * 0.18, 0.04);
        p.hand(-1, -0.27 - 0.2 * a, 1.08 + 0.12 * a, 0.22);
        p.hand(1, 0.27 + 0.2 * a, 1.08 + 0.12 * a + 0.02 * s(q * 4), 0.22);
        r.rotation.y = 0.25 + s(q * 0.9) * 0.5;
        t.rotation.y = -0.2 + s(q * 0.9 + 0.6) * 0.4;
        k.position.y = 0.42 + Math.abs(s(q * 3)) * 0.08;
        k.rotation.y = 0.05;
        k.set({ mouth: m, wide: 1.4 });
      },
    };
  },
  // 9 พนักงานร้านยื่นใบเสนอราคา
  /** brand: คลิปสั้นเสนอราคาเสื้อแทนกระต่าย */
  s09(brand) {
    const c = N("#1a2748", 0.045, 0.75, "#c5d5ff", "#4a4052");
    room(c, { wall: "#93a5d4", floor: "#9a7a58" });
    shopBack(c, -2.2, 1, brand ? "InkGift" : undefined);
    const b = desk(2.5, 0.62, 0.88, "#d3b68c");
    b.position.set(0, 0, -0.1);
    c.add(b);
    const p = person(STAFF);
    p.position.set(0.62, 0, -0.62);
    p.rotation.y = -0.55;
    c.add(p);
    const d = person(DES);
    d.position.set(-0.72, 0, -0.6);
    d.rotation.y = 0.75;
    c.add(d);
    const r = brand ? tee(...TEES[0]) : rabbit();
    r.scale.setScalar(brand ? 0.5 : 0.34);
    r.position.set(-0.38, 0.88, 0.04);
    r.rotation.y = 0.3;
    c.add(r);
    const f = tee(...TEES[2]);
    f.scale.setScalar(0.62);
    f.position.set(0.82, 0.89, 0.02);
    f.rotation.y = -0.25;
    c.add(f);
    const k = drip();
    k.scale.setScalar(0.27);
    k.position.set(0.28, 0.88, 0.1);
    c.add(k);
    const Q = quote(0.3, brand ? 14 : 21);
    p.body.add(Q);
    lt(c, "#fff0d6", 34, [0.8, 2.8, 2.1], { to: [0, 1.1, -0.5], a: 0.65 });
    lt(c, "#8fb0ff", 20, [-2.6, 2.4, 0.6], { to: [0, 1, -0.5], a: 0.8, sh: false });
    return {
      c,
      k,
      cams: (C) => [
        [0, [0.02, 1.52, 1.85], [0.0, 1.29, -0.5], 42],
        [C(3.26), [0.75, 1.55, 0.95], [-0.25, 1.2, -0.5], 47],
      ],
      u(q, m, C) {
        const a = ease((q - C(2.1)) * 1.6);
        const x = -0.02 - 0.12 * a,
          y = 1.16 + 0.12 * a,
          z = 0.3 + 0.2 * a;
        p.hand(-1, x - 0.1, y - 0.02, z);
        p.hand(1, x + 0.17, y - 0.05, z - 0.01);
        Q.position.set(x + 0.04, y + 0.14, z + 0.03);
        Q.rotation.set(-0.08, 0.5, 0.03);
        p.face({ mouth: q % 0.9 < 0.45 ? "open" : "smile", look: -0.5 });
        p.head.rotation.set(0.05, -0.12, 0.03 * s(q * 3));
        d.face({ mouth: a > 0.8 ? "smile" : "soft", look: 0.6, blink: bl(q, 1.7) });
        d.head.rotation.set(0.08 + 0.05 * s(q * 3) * a, 0.1, 0);
        d.hand(1, 0.12, 1.15 + 0.05 * a, 0.28 + 0.08 * a);
        d.hand(-1, -0.22, 0.98, 0.26);
        k.visible = q < C(3.26);
      k.rotation.y = 0.25 * s(q * 1.5);
        k.set({ mouth: m, wide: 1.2 });
        r.rotation.y = 0.3 + q * 0.15;
      },
    };
  },
  // 11 คนซื้อเลือกเสื้อ
  s11() {
    const c = N("#22335f", 0.04, 0.85, "#d4e0ff", "#5a4a50");
    room(c, { wall: "#a9b9e2", floor: "#b08d66" });
    const k0 = rack(TEES);
    k0.position.set(0.45, 0, -1.15);
    c.add(k0);
    const sg = sign("เปิดจองแล้ววันนี้", 1.9, 0.32, { size: 96 });
    sg.position.set(0.45, 2.2, -2.45);
    c.add(sg);
    const p = person(BUY);
    p.position.set(-0.78, 0, -0.55);
    p.rotation.y = 0.75;
    c.add(p);
    const ph = phone("#e8efff");
    p.body.add(ph);
    const k = drip();
    k.scale.setScalar(0.34);
    c.add(k);
    plinth(c, 0.02, 0.15, 0.78, 0.19);
    const ch = rbox(0.22, 0.12, 0.02, 0.01, M("#1d4ed8"), null, c);
    ch.visible = false;
    plinth(c, 1.72, -0.95, 0.75, 0.24);
    const r = rabbit("#fff", "#ff7a6b");
    r.scale.setScalar(0.45);
    r.position.set(1.72, 0.76, -0.95);
    r.rotation.y = -0.4;
    c.add(r);
    lt(c, "#fff0d6", 36, [0.4, 2.85, 1.9], { to: [0.2, 1, -1], a: 0.7 });
    lt(c, "#9ab6ff", 16, [-2.6, 2.4, 1], { to: [0, 1, -0.8], a: 0.8, sh: false });
    return {
      c,
      k,
      cams: (C) => [
        [0, [0.3, 1.42, 2.02], [0.28, 1.16, -0.9], 42],
        [C(1.32), [0.02, 1.42, 0.14], [0.03, 1.12, -1.1], 64],
        [C(2.78), [-0.45, 1.42, 1.15], [-1.05, 1.25, -0.5], 40],
      ],
      u(q, m, C) {
        const a = ease((q - C(1.0)) * 2);
        p.face({ mouth: a > 0.7 ? "smile" : "open", look: 0.7, blink: bl(q, 2.2) });
        p.head.rotation.set(0, 0.25, 0);
        p.hand(1, 0.3, 1.1 + 0.24 * a, 0.24 + 0.2 * a);
        p.hand(-1, -0.12, 1.14, 0.32);
        ph.position.set(-0.05, 1.22, 0.42);
        ph.rotation.set(-0.4, PI, 0);
        const T1 = k0.children.filter((o) => o.isGroup);
        T1.forEach((t, i) => {
          t.rotation.y = 0.12 * s(q * 1.6 + i) + (i == 0 ? -0.35 * (1 - a) : 0);
          t.position.z = i == 0 ? 0.18 * a : 0;
        });
        k.position.set(0.02, 0.79 + Math.abs(s(q * 3)) * 0.06, 0.15);
        k.rotation.y = 0.1;
        k.set({ mouth: m, wide: 1.3 });
      },
    };
  },
  // 13 ร้านเดินเครื่อง สกรีนเสื้อ แพ็กของ
  s13(brand) {
    const c = N("#1d2c52", 0.045, 0.75, "#c5d5ff", "#4a4052");
    room(c, { wall: "#8fa2d2", floor: "#69738c", tile: 1 });
    shopBack(c, -2.2, 1, brand ? "InkGift" : undefined);
    const d = desk(2.3, 0.7, 0.78, "#7d8aa8");
    d.position.set(-1.05, 0, -1.3);
    c.add(d);
    const it = [0, 1].map((i) => {
      const r = rabbit(i ? "#ffd166" : "#f3f5fa", i ? "#20263a" : "#1d4ed8");
      r.scale.setScalar(0.38);
      const P = printer(r, { on: 1, spool: i ? "#ffd166" : "#f3f5fa" });
      P.position.set(-1.6 + i * 0.95, 0.78, -1.35);
      c.add(P);
      return P;
    });
    const b = desk(2.6, 0.75, 0.86, "#d3b68c");
    b.position.set(0.25, 0, -0.05);
    c.add(b);
    const p = person(STAFF);
    p.position.set(-0.28, 0, -0.68);
    c.add(p);
    const e = person({ ...STAFF2, apron: "#1d4ed8", cap: "#1d4ed8" });
    e.position.set(0.95, 0, -0.7);
    e.rotation.y = -0.15;
    c.add(e);
    const bx = new T.Group();
    bx.position.set(-0.28, 0.86, -0.08);
    c.add(bx);
    const cm = M("#c39a68", { roughness: 0.95, side: 2 });
    for (const [x, z, w, l] of [
      [0, 0.17, 0.42, 0.012],
      [0, -0.17, 0.42, 0.012],
      [0.21, 0, 0.012, 0.34],
      [-0.21, 0, 0.012, 0.34],
    ])
      box(w, 0.22, l, cm, [x, 0.11, z], bx);
    box(0.42, 0.01, 0.13, cm, [0, 0.23, 0.23], bx, [0.6, 0, 0]);
    const r = rabbit();
    r.scale.setScalar(0.36);
    bx.add(r);
    rbox(0.62, 0.1, 0.5, 0.03, M("#2b3145", { roughness: 0.4 }), [0.95, 0.91, -0.02], c);
    const pr = new T.Group();
    pr.position.set(0.95, 1.0, -0.25);
    c.add(pr);
    const f = tee(...TEES[1]);
    f.scale.set(0.85, 0.85, 0.12);
    f.rotation.x = -PI / 2;
    f.position.set(0.95, 0.985, 0.27);
    c.add(f);
    rbox(0.56, 0.06, 0.44, 0.03, M("#aab3c5", { metalness: 0.7, roughness: 0.3 }), [0, 0.0, 0.24], pr);
    rbox(0.36, 0.035, 0.05, 0.015, M("#1d4ed8"), [0, 0.08, 0.46], pr);
    [
      [1.95, 0],
      [1.95, 0.3],
      [2.35, 0],
    ].forEach(([x, y]) => carton(0.38, [x, y, -1.1], c, 0.1));
    const k = drip();
    k.scale.setScalar(0.28);
    k.position.set(0.33, 0.86, 0.12);
    c.add(k);
    lt(c, "#fff0d6", 36, [0.6, 2.85, 2], { to: [0.1, 1, -0.6], a: 0.7 });
    lt(c, "#8fb0ff", 22, [-2.6, 2.4, 0.8], { to: [0, 1, -1], a: 0.8, sh: false });
    return {
      c,
      k,
      cams: (C) => [
        [0, [-1.0, 1.45, 0.1], [-1.2, 1.15, -1.35], 46],
        [C(0.78), [1.25, 1.7, 1.1], [0.95, 1.17, -0.3], 42],
        [C(1.64), [-0.05, 1.62, 1.15], [-0.28, 1.22, -0.4], 42],
        [C(2.68), [0.35, 1.75, 1.85], [0.25, 1.17, -0.5], 47],
      ],
      u(q, m, C) {
        it.forEach((P, i) => P.nozzle(0.12 * s(q * 6 + i * 2), 0.58 + 0.0 * q));
        const a = ease((q - C(1.72)) * 1.7),
          y = 1.5 - 0.42 * a + 0.02 * s(q * 3) * (1 - a);
        r.position.set(0, y - 0.86 + 0 - 0.18, 0);
        p.hand(-1, -0.12, y - 0.02, 0.56);
        p.hand(1, 0.12, y - 0.02, 0.56);
        p.head.rotation.set(0.3 * (1 - ease((q - C(2.9)) * 3)), 0, 0);
        p.face({ mouth: "smile", lookY: q > C(3) ? 0 : 0.8, blink: bl(q, 1.2) });
        const o = 0.5 + 0.5 * s(q * 3.2);
        pr.rotation.x = -0.95 * o;
        e.hand(-1, -0.1, 1.05 + 0.4 * o, 0.5 - 0.12 * o);
        e.hand(1, 0.12, 1.05 + 0.4 * o, 0.5 - 0.12 * o);
        e.head.rotation.set(0.3, 0, 0);
        e.face({ mouth: "soft", lookY: 0.8, blink: bl(q, 1) });
        k.visible = q < C(1.64) || q >= C(2.68);
        k.rotation.y = 0.5 * s(q * 2);
        k.position.y = 0.86 + Math.abs(s(q * 5)) * 0.05;
        k.set({ mouth: m, wide: 1.3 });
      },
    };
  },
  // 15 จ้างผลิต: เจ้าของร้านกาแฟกับร้านสามร้าน
  s15() {
    const c = N("#1f3166", 0.045, 0.8, "#c5d5ff", "#4a4052");
    mesh(new T.CircleGeometry(7, 64), M("#3a57a6", { roughness: 0.55 }), null, c, [-PI / 2, 0, 0]);
    mesh(new T.CylinderGeometry(4.2, 4.2, 5, 64, 1, true), new T.MeshStandardMaterial({ color: "#31509f", side: 1, roughness: 1 }), [0, 2, 0], c);
    const o = person(CAFE);
    o.position.set(-1.12, 0, 0.1);
    o.rotation.y = 0.85;
    c.add(o);
    const t = tee("#f5efe6", "#6b4632", "#e9b949");
    t.scale.setScalar(0.72);
    o.body.add(t);
    const P = [STAFF, { ...STAFF2, apron: "#13743a", cap: "#13743a", logo: false }, { ...STAFF2, skin: "#b97c55", apron: "#d9793f", cap: "#d9793f", logo: false }].map((q, i) => {
      const p = person(q);
      p.position.set(0.12 + i * 0.62, 0, -0.55 + i * 0.12);
      p.rotation.y = -0.5 - i * 0.12;
      c.add(p);
      const s1 = sign(["฿9,500\n10 วัน", "฿8,900\n14 วัน", "฿10,200\n7 วัน"][i], 0.4, 0.28, { bg: "#fff", fg: "#111318", lit: 1, size: 240 });
      p.body.add(s1);
      return [p, s1];
    });
    const k = drip();
    k.scale.setScalar(0.36);
    k.position.set(-0.38, 0.6, 0.3);
    plinth(c, -0.38, 0.3, 0.86, 0.17);
    c.add(k);
    const ring = mesh(new T.TorusGeometry(0.34, 0.02, 8, 48), new T.MeshBasicMaterial({ color: "#7fb0ff" }), [0.12, 0.02, -0.55], c, [PI / 2, 0, 0]);
    lt(c, "#fff1dc", 46, [0.2, 3.6, 3], { to: [0, 1, -0.2], a: 0.65 });
    lt(c, "#8fb0ff", 30, [-3, 3, -1.5], { to: [0, 1, 0], a: 0.8, sh: false });
    return {
      c,
      k,
      cams: (C) => [
        [0, [-0.25, 1.45, 2.15], [-0.72, 1.36, 0.1], 42],
        [C(1), [0.05, 1.45, 2.8], [0.12, 1.24, -0.2], 42],
        [C(3.66), [-0.45, 1.45, 2.15], [-0.42, 1.38, -0.2], 43],
      ],
      u(q, m, C) {
        t.position.set(0.02, 1.0, 0.36);
        t.rotation.y = 0;
        o.hand(-1, -0.2, 1.28, 0.36);
        o.hand(1, 0.24, 1.28, 0.36);
        o.face({ mouth: "smile", look: 0.6, blink: bl(q, 1.5) });
        P.forEach(([p, g], i) => {
          const w = i ? 1 - ease((q - C(2.9)) * 3) : 1,
            a = ease((q - C(1.04 + i * 0.42)) * 4) * w;
          p.hand(1, 0.2, 0.95 + 0.2 * a, 0.27);
          p.hand(-1, -0.2, 0.95 + 0.2 * a, 0.27);
          g.position.set(0, 1.0 + 0.22 * a, 0.36);
          g.visible = a > 0.05;
          p.face({ mouth: a > 0.5 ? "smile" : "soft", look: -0.5 });
          p.head.rotation.y = -0.15;
        });
        const w = cl((q - C(2.64)) * 4);
        ring.scale.setScalar(0.01 + w);
        k.rotation.y = 0.1;
        k.position.y = 0.87 + Math.abs(s(q * 3)) * 0.06;
        k.set({ mouth: m, wide: 1.2 });
      },
    };
  },
};
// ภาพสินค้าพื้นโปร่งใสสำหรับสไลด์
export const P = {
  rabbit: () => [rabbit(), [1.05, 1.05, 3.1], [0, 0.67, 0], 29],
  lamp: () => [lamp(1), [0, 0.75, 1.9], [0, 0.35, 0], 26],
  tee: () => [tee(...TEES[0]), [-0.35, 0.5, 2.2], [0, 0.33, 0], 24],
  teeb: () => [tee(...TEES[1]), [-0.35, 0.5, 2.2], [0, 0.33, 0], 24],
  teec: () => [tee(...TEES[2]), [-0.35, 0.5, 2.2], [0, 0.33, 0], 24],
  dask: () => {
    const k = drip();
    k.set({ mouth: 0.35, worry: 0.8, wide: 0.7 });
    k.rotation.y = 0.35;
    return [k, [0, 0.75, 3.2], [0, 0.65, 0], 28];
  },
  dhappy: () => {
    const k = drip();
    k.set({ mouth: 0.75, wide: 1.5 });
    k.rotation.y = 0.2;
    return [k, [0, 0.75, 3.2], [0, 0.65, 0], 28];
  },
  staff: () => {
    const p = person(STAFF);
    p.face({ mouth: "smile" });
    p.hand(1, 0.2, 1.4, 0.3);
    return [p, [0.5, 1.45, 2.2], [0, 1.38, 0], 27];
  },
  designer: () => {
    const p = person(DES);
    p.face({ worry: 1, mouth: "flat" });
    return [p, [-0.4, 1.5, 2.2], [0, 1.45, 0], 24];
  },
  buyer: () => {
    const p = person(BUY);
    p.face({ worry: 1, mouth: "open" });
    return [p, [0.3, 1.5, 2.2], [0, 1.45, 0], 24];
  },
  shopsad: () => {
    const p = person(STAFF);
    p.face({ worry: 1, mouth: "flat", look: 0.5 });
    return [p, [0, 1.5, 2.2], [0, 1.45, 0], 24];
  },
};

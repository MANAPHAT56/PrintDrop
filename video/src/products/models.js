/* global Path2D */
// สินค้าตัวอย่างของ PrintDrop ออกแบบเองทั้งหมด ใช้เป็นภาพในเว็บและในคลิป
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { cyl, dripTex, drip, lamp, lt, M, mesh, phone, PLA, rabbit, rbox, sph, T, tee, V } from "../story/three/kit.js";

const PI = Math.PI,
  BLUE = "#1d4ed8",
  INK = "#15181f",
  WHITE = "#f7f8fb";
const group = (...kids) => {
  const g = new T.Group();
  g.add(...kids);
  return g;
};
const at = (o, p, s = 1, r = [0, 0, 0]) => {
  o.position.set(...p);
  o.scale.setScalar(s);
  o.rotation.set(...r);
  return o;
};
const base = (g, r = 0.42, col = "#20263a") => {
  cyl(r, r + 0.04, 0.08, PLA(col), [0, 0.04, 0], g, null, 48);
  cyl(r - 0.04, r, 0.03, PLA("#aeb7cc"), [0, 0.095, 0], g, null, 48);
};
const smile = (o = {}) => {
  const k = drip();
  k.set({ mouth: 0, ...o });
  return k;
};

// ---- ลายสกรีน ----
const DROP = "M24 2c2.5 0 4 2 5.5 4.8C33.5 14.5 44 22 44 35a20 19 0 0 1-40 0C4 22 14.5 14.5 18.5 6.8 20 4 21.5 2 24 2z";
/** โลโก้หยดยิ้ม กึ่งกลางที่ (x, y) กว้างราว 40 หน่วยก่อนคูณ s */
const face = (g, x, y, s, body, inner, line, wink) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.translate(-24, -28);
  g.fillStyle = body;
  g.fill(new Path2D(DROP));
  g.fillStyle = inner;
  g.beginPath();
  g.ellipse(24, 36, 14, 11.5, 0, 0, 7);
  g.fill();
  g.fillStyle = "#ffb9cc";
  for (const q of [13.8, 34.2]) {
    g.beginPath();
    g.arc(q, 38, 2.6, 0, 7);
    g.fill();
  }
  g.fillStyle = g.strokeStyle = line;
  g.lineWidth = 2.4;
  g.lineCap = "round";
  g.beginPath();
  g.arc(18, 33, 2.4, 0, 7);
  g.fill();
  g.beginPath();
  if (wink) {
    g.moveTo(27.5, 33.5);
    g.quadraticCurveTo(30, 31, 32.5, 33.5);
    g.stroke();
  } else {
    g.arc(30, 33, 2.4, 0, 7);
    g.fill();
  }
  g.beginPath();
  g.moveTo(21.5, 38);
  g.quadraticCurveTo(24, 40.5, 26.5, 38);
  g.stroke();
  g.restore();
};
const print = (draw) => (g, x, y, s, ink, hi, bg) => {
  g.save();
  g.translate(x, y);
  g.scale(s * 1.24, s); // ชดเชยสัดส่วนของผืนผ้า 0.52 x 0.65 ต่อพื้นที่ลายจัตุรัส
  g.textAlign = "center";
  draw(g, ink, hi, bg);
  g.restore();
};
/** โลโก้กับชื่อแบรนด์ */
const logoArt = print((g, ink, hi, bg) => {
  face(g, 0, -40, 4.3, ink, ink === "#ffffff" ? BLUE : "#ffffff", ink === "#ffffff" ? "#ffffff" : "#111318");
  g.fillStyle = bg === INK ? "#ffffff" : ink;
  g.font = "700 62px Kodchasan";
  g.fillText("PrintDrop", 0, 142);
});
/** โลโก้บนเสื้อในฉากของคลิปสั้น เสื้อเข้มใช้หมึกขาว */
export const brandArt = (g, x, y, s, ink, hi, bg) => logoArt(g, x, y, s, bg === WHITE ? ink : "#ffffff", hi, bg);
/** หยดเรียงแถว มีหนึ่งตัวขยิบตา */
const rowsArt = print((g) => {
  const tone = [BLUE, "#6f93ff", INK];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) face(g, (c - 1) * 104, -92 + r * 108, 1.9, tone[(r + c) % 3], "#ffffff", "#111318", r === 1 && c === 1);
});
/** หยดที่ประกอบจากชั้นพิมพ์ */
const layersArt = print((g) => {
  g.save();
  g.translate(-24 * 5, -46 - 28 * 5);
  g.scale(5, 5);
  g.clip(new Path2D(DROP));
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i < 5 ? "#9db8ff" : i < 9 ? "#5b8cff" : "#2f62f0";
    g.fillRect(0, 2 + i * 4, 48, 2.9);
  }
  g.restore();
  g.fillStyle = "#ffffff";
  g.font = "700 40px Kodchasan";
  g.fillText("LAYER BY LAYER", 0, 138);
  g.font = "700 23px Kodchasan";
  g.fillStyle = "#9db8ff";
  g.fillText("PrintDrop", 0, 172);
});

// ---- งานพิมพ์ 3D ----
/** หยดนักบินอวกาศ */
const astronaut = () => {
  const g = new T.Group();
  base(g, 0.5);
  g.add(at(smile(), [0, 0.13, 0], 0.72));
  const w = PLA(WHITE),
    b = PLA("#7f9dff");
  mesh(new T.TorusGeometry(0.4, 0.055, 14, 56), w, [0, 0.2, 0], g, [PI / 2, 0, 0]);
  rbox(0.42, 0.44, 0.16, 0.05, w, [0, 0.46, -0.42], g);
  for (const s of [-1, 1]) {
    cyl(0.075, 0.075, 0.46, b, [s * 0.15, 0.48, -0.54], g, null, 24);
    sph(0.075, b, [s * 0.15, 0.71, -0.54], g);
    sph(0.1, w, [s * 0.36, 0.4, 0.12], g, [0.9, 0.9, 0.9]);
  }
  const glass = mesh(new T.SphereGeometry(0.62, 48, 32, 0, PI * 2, 0, 2.05), new T.MeshPhysicalMaterial({ color: "#dbe7ff", roughness: 0.03, transparent: true, opacity: 0.17, clearcoat: 1, depthWrite: false }), [0, 0.52, 0], g);
  glass.castShadow = false;
  cyl(0.012, 0.012, 0.2, w, [0.28, 1.13, 0], g, [0, 0, -0.3], 10);
  sph(0.04, PLA("#ffd166"), [0.31, 1.24, 0], g);
  return g;
};
/** หยดอัศวิน */
const knight = () => {
  const g = new T.Group();
  base(g, 0.5);
  g.add(at(smile(), [0, 0.13, 0], 0.8));
  const metal = new T.MeshPhysicalMaterial({ color: "#c3ccdd", roughness: 0.28, metalness: 0.75, clearcoat: 0.4 }),
    gold = PLA("#ffd166"),
    navy = PLA("#20263a");
  mesh(new T.TorusGeometry(0.315, 0.03, 12, 48), metal, [0, 0.83, -0.02], g, [PI / 2 - 0.16, 0, 0]);
  for (let i = 0; i < 5; i++) mesh(new T.ConeGeometry(0.045, 0.13, 4), gold, [Math.sin((i - 2) * 0.55) * 0.31, 0.92 + 0.02 * Math.cos(i - 2), Math.cos((i - 2) * 0.55) * 0.31 - 0.02], g, [0, (i - 2) * 0.55, 0]);
  // โล่มีโลโก้
  const sh = new T.Shape();
  sh.moveTo(-0.19, 0.2);
  sh.quadraticCurveTo(0, 0.27, 0.19, 0.2);
  sh.quadraticCurveTo(0.2, -0.1, 0, -0.27);
  sh.quadraticCurveTo(-0.2, -0.1, -0.19, 0.2);
  const opt = { depth: 0.04, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.015, bevelSegments: 4, curveSegments: 24 };
  const s = group(mesh(new T.ExtrudeGeometry(sh, opt), navy), mesh(new T.PlaneGeometry(0.22, 0.257), new T.MeshStandardMaterial({ map: dripTex("#fff"), transparent: true }), [0, 0.0, 0.058]));
  g.add(at(s, [-0.45, 0.42, 0.28], 1, [0, -0.35, 0.05]));
  const sw = new T.Group();
  rbox(0.07, 0.62, 0.022, 0.01, metal, [0, 0.42, 0], sw);
  mesh(new T.ConeGeometry(0.05, 0.1, 4), metal, [0, 0.77, 0], sw, [0, PI / 4, 0]).scale.z = 0.3;
  rbox(0.25, 0.05, 0.05, 0.02, gold, [0, 0.1, 0], sw);
  cyl(0.025, 0.025, 0.16, navy, [0, 0.01, 0], sw);
  sph(0.04, gold, [0, -0.09, 0], sw);
  g.add(at(sw, [0.48, 0.36, 0.2], 1, [0, -0.2, -0.16]));
  return g;
};
/** หุ่นยนต์ที่หน้าจอเป็นหยดยิ้ม */
const robot = () => {
  const g = new T.Group(),
    w = PLA(WHITE),
    b = PLA(BLUE),
    n = PLA("#20263a"),
    y = PLA("#ffd166");
  base(g, 0.46);
  for (const s of [-1, 1]) {
    rbox(0.2, 0.13, 0.3, 0.05, n, [s * 0.16, 0.18, 0.04], g);
    cyl(0.055, 0.055, 0.16, w, [s * 0.16, 0.3, 0], g);
    sph(0.085, b, [s * 0.31, 0.62, 0], g);
    const arm = new T.CatmullRomCurve3(s < 0 ? [V(-0.31, 0.62, 0), V(-0.43, 0.5, 0.05), V(-0.4, 0.38, 0.16)] : [V(0.31, 0.62, 0), V(0.45, 0.66, 0.04), V(0.48, 0.85, 0.08)]);
    mesh(new T.TubeGeometry(arm, 20, 0.045, 14), w, null, g);
    sph(0.075, n, arm.points[2].toArray(), g);
  }
  rbox(0.5, 0.42, 0.36, 0.09, b, [0, 0.55, 0], g);
  rbox(0.26, 0.17, 0.03, 0.015, w, [0, 0.55, 0.18], g);
  ["#ff7a8a", "#ffd166", "#4ade80"].forEach((c, i) => sph(0.026, PLA(c), [-0.07 + i * 0.07, 0.55, 0.198], g));
  cyl(0.09, 0.09, 0.07, n, [0, 0.79, 0], g);
  rbox(0.72, 0.52, 0.44, 0.13, w, [0, 1.07, 0], g);
  rbox(0.56, 0.37, 0.05, 0.02, n, [0, 1.07, 0.21], g);
  mesh(new T.PlaneGeometry(0.27, 0.315), new T.MeshBasicMaterial({ map: dripTex("#7fa4ff"), transparent: true }), [0, 1.075, 0.238], g);
  for (const s of [-1, 1]) cyl(0.085, 0.085, 0.07, b, [s * 0.385, 1.07, 0], g, [0, 0, PI / 2], 28);
  cyl(0.014, 0.014, 0.15, n, [0, 1.4, 0], g);
  sph(0.05, y, [0, 1.49, 0], g);
  return g;
};
/** กระถางหยดยิ้ม */
const pot = () => {
  const g = new T.Group(),
    b = PLA(BLUE),
    w = PLA("#ffffff"),
    k = PLA("#111318"),
    pk = PLA("#ffb9cc");
  const pts = [
    [0.001, 0],
    [0.3, 0],
    [0.36, 0.03],
    [0.44, 0.2],
    [0.46, 0.36],
    [0.43, 0.52],
    [0.39, 0.62],
    [0.35, 0.62],
    [0.34, 0.52],
    [0.001, 0.52],
  ].map((p) => new T.Vector2(...p));
  mesh(new T.LatheGeometry(pts, 96), b, null, g);
  sph(0.3, w, [0, 0.29, 0.27], g, [1, 0.72, 0.72], 64);
  for (const s of [-1, 1]) {
    sph(0.038, k, [s * 0.115, 0.335, 0.462], g, [1, 1.15, 0.5]);
    sph(0.04, pk, [s * 0.195, 0.25, 0.425], g, [1, 0.75, 0.4]);
  }
  mesh(new T.TorusGeometry(0.04, 0.011, 8, 24, PI), k, [0, 0.265, 0.487], g, [0, 0, PI]);
  cyl(0.345, 0.345, 0.02, M("#4a3628", { roughness: 1 }), [0, 0.56, 0], g, null, 48);
  const leaf = ["#3f9f6c", "#57b981", "#86d3a4"].map((c) => M(c, { roughness: 0.55 }));
  const rose = (x, z, s) => {
    const r = new T.Group();
    [
      [9, 0.17, 1.05],
      [8, 0.12, 0.7],
      [6, 0.07, 0.35],
    ].forEach(([n, R, tilt], ring) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2 + ring * 0.4,
          e = sph(0.07, leaf[ring], [Math.cos(a) * R, 0.06 + ring * 0.055, Math.sin(a) * R], r, [0.62, 1.55, 0.36], 16);
        e.rotation.set(0, -a + PI / 2, 0);
        e.rotateX(tilt);
      }
    });
    g.add(at(r, [x, 0.58, z], s));
  };
  rose(-0.07, 0.07, 1.15);
  rose(0.19, -0.1, 0.72);
  rose(-0.18, -0.17, 0.62);
  return g;
};
/** แจกันบิดเกลียว */
const vase = () => {
  const g = new T.Group(),
    N = 220,
    H = 140,
    p = [],
    ix = [];
  for (let j = 0; j <= H; j++)
    for (let i = 0; i <= N; i++) {
      const v = j / H,
        a = (i / N) * PI * 2,
        r = (0.2 + 0.13 * Math.sin(Math.pow(v, 0.8) * PI * 0.98 + 0.25) - 0.03 * v) * (1 + 0.075 * Math.cos(12 * a + v * 6));
      p.push(r * Math.cos(a), v * 0.86, r * Math.sin(a));
    }
  for (let j = 0; j < H; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i,
        b = a + N + 1;
      ix.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  mesh(geo, new T.MeshPhysicalMaterial({ color: BLUE, roughness: 0.35, clearcoat: 0.5, side: 2 }), null, g);
  const stem = M("#5d7f63");
  [
    [-0.14, 1.42, 0.02, 0.085],
    [0.03, 1.55, -0.04, 0.1],
    [0.17, 1.36, 0.05, 0.08],
  ].forEach(([x, y, z, r]) => {
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(x * 0.15, 0.3, 0), V(x * 0.45, 0.9, z * 0.5), V(x, y, z)]), 24, 0.01, 8), stem, null, g);
    for (let i = 0; i < 7; i++) sph(r * 0.52, PLA("#ffffff"), [x + Math.cos(i * 0.9) * r * 0.62, y + Math.sin(i * 0.9) * r * 0.62, z + 0.01], g, [1, 1, 0.45], 14);
    sph(r * 0.38, PLA("#ffd166"), [x, y, z + 0.045], g, null, 14);
  });
  return g;
};
/** ที่วางมือถือ มีหยดพิงอยู่ข้าง ๆ */
const stand = () => {
  const g = new T.Group(),
    w = PLA("#ffffff"),
    b = PLA(BLUE);
  rbox(1.15, 0.09, 0.62, 0.04, w, [0, 0.045, 0], g);
  rbox(0.5, 0.06, 0.09, 0.025, b, [-0.22, 0.12, 0.2], g);
  rbox(0.4, 0.62, 0.06, 0.03, b, [-0.22, 0.4, -0.13], g, [-0.3, 0, 0]);
  const ph = phone("#e3eaff");
  ph.screen.add(mesh(new T.PlaneGeometry(0.046, 0.054), new T.MeshBasicMaterial({ map: dripTex(), transparent: true }), [0, 0.01, 0.0006]));
  g.add(at(ph, [-0.22, 0.565, 0.055], 5, [-0.3, 0, 0]));
  g.add(at(smile(), [0.33, 0.09, 0.05], 0.42, [0, -0.25, 0]));
  return g;
};

// ---- รายการภาพ: [ชื่อไฟล์, วัตถุ, กล้อง, จุดที่มอง, มุมรับภาพ, สีพื้น] ----
const SKY = "#dfe7fb",
  PALE = "#eef1f8",
  DEEP = "#c9d6fa";
const SHIRT = [[0.18, 0.52, 2.4], [0, 0.35, 0], 25];
const shirt =
  (col, ink, artwork) =>
  () =>
    tee(col, ink, "#ffffff", { art: artwork });
export const PRODUCTS = [
  ["printdrop-tee", shirt(WHITE, BLUE, logoArt), ...SHIRT, DEEP],
  ["printdrop-tee-black", shirt(INK, "#3b6bff", logoArt), ...SHIRT, SKY],
  ["printdrop-tee-blue", shirt(BLUE, "#ffffff", logoArt), ...SHIRT, SKY],
  ["printdrop-tee-2", shirt(WHITE, BLUE, logoArt), [0.3, 0.5, 1.25], [0.02, 0.36, 0], 25, DEEP],
  ["drop-tee", shirt("#e6edff", BLUE, rowsArt), ...SHIRT, DEEP],
  ["drop-tee-2", shirt("#e6edff", BLUE, rowsArt), [-0.35, 0.45, 1.2], [0, 0.34, 0], 25, DEEP],
  ["layer-tee", shirt(INK, "#ffffff", layersArt), ...SHIRT, DEEP],
  ["rabbit-pilot", () => rabbit(), [0.95, 1.05, 3.5], [0, 0.68, 0], 29, SKY],
  ["rabbit-pilot-pink", () => rabbit("#fff4f7", "#f06a94"), [0.95, 1.05, 3.5], [0, 0.68, 0], 29, "#fbe4ec"],
  ["rabbit-pilot-green", () => rabbit("#f4fbf6", "#2f9e6a"), [0.95, 1.05, 3.5], [0, 0.68, 0], 29, "#dff3e8"],
  ["rabbit-pilot-2", () => rabbit(), [0.5, 1.0, 1.9], [0, 0.86, 0], 26, SKY],
  ["rabbit-pilot-3", () => rabbit(), [-2.3, 1.2, -1.9], [0, 0.66, 0], 30, SKY],
  ["drop-astronaut", astronaut, [0.9, 1.1, 3.6], [0, 0.6, 0], 27, SKY],
  ["drop-astronaut-2", astronaut, [0.5, 0.75, 2.1], [0, 0.55, 0], 27, SKY],
  ["drop-astronaut-3", astronaut, [-2.5, 1.3, -2.3], [0, 0.6, 0], 27, SKY],
  ["drop-knight", knight, [0.55, 0.95, 3.5], [0, 0.56, 0], 27, DEEP],
  ["drop-robot", robot, [0.9, 1.2, 3.9], [0, 0.78, 0], 28, PALE],
  ["drop-pot", pot, [0.5, 1.05, 2.9], [0, 0.42, 0], 27, PALE],
  ["twist-vase", vase, [0.6, 1.1, 4.1], [0, 0.78, 0], 28, PALE],
  ["twist-lamp", () => lamp(0.55), [0, 0.8, 2.6], [0, 0.35, 0], 24, "#26345f"],
  ["phone-stand", stand, [0.7, 0.95, 3.2], [0, 0.48, 0], 26, DEEP],
];

let renderer, env;
const built = {};
/** วาดสินค้าลง canvas บนฉากสตูดิโอ turn คือมุมหมุนเพิ่ม */
export const drawProduct = (canvas, name, turn = 0, far = 1) => {
  const { width: W, height: H } = canvas;
  if (!renderer) {
    renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    env = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  }
  const [, make, pos, to, fov, bg] = PRODUCTS.find((p) => p[0] === name);
  const { c, o } = (built[name] ||= (() => {
    const c = new T.Scene(),
      o = make();
    c.environment = env;
    c.environmentIntensity = 0.5;
    c.background = new T.Color(bg);
    // พื้นรับเฉพาะเงา สีพื้นจึงเท่ากับฉากหลังพอดี
    const floor = mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.16, color: "#0b1430" }), [0, 0, 0], c, [-PI / 2, 0, 0]);
    floor.castShadow = false;
    c.add(o);
    lt(c, "#fff6ea", 46, [1.8, 3.6, 2.8], { to: [0, 0.5, 0] });
    lt(c, "#b7c9ff", 26, [-3, 2.2, -1.6], { to: [0, 0.6, 0], sh: false });
    return { c, o };
  })());
  o.rotation.y = turn;
  const cam = new T.PerspectiveCamera(fov, W / H, 0.05, 60);
  cam.position.set(...pos).sub(V(...to)).multiplyScalar(far).add(V(...to));
  cam.lookAt(...to);
  renderer.setSize(W, H, false);
  renderer.render(c, cam);
  canvas.getContext("2d").drawImage(renderer.domElement, 0, 0, W, H);
};

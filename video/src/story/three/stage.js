/* global document */
// วาดฉาก 3 มิติลง canvas ของ Remotion ผลลัพธ์ขึ้นกับเวลาอย่างเดียว ทุก tab ที่เรนเดอร์จึงได้ภาพตรงกัน
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { setSceneArt, drip, lt, reseed, T } from "./kit.js";
import { brandArt } from "../../products/models.js";
import { S } from "./scenes.js";

let renderer, env, narrator;
const built = {};
const setup = () => {
  if (renderer) return;
  renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  env = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
};
const grain = document.createElement("canvas");
grain.width = 640;
grain.height = 360;

/** key เช่น s01, t วินาทีในฉาก, mouth(t) ความดังเสียงพูด 0-1, cue แปลงเวลาในไฟล์เสียงต้นฉบับเป็นเวลาในฉาก */
export const drawScene = (canvas, key, t, mouth, cue, cams) => {
  setup();
  // ฉากแนวตั้งของคลิปสั้นใช้เสื้อลาย PrintDrop ฉากแนวนอนคงลายเดิม
  const brand = canvas.height > canvas.width;
  const scene = (built[key + brand] ||= (() => {
    reseed(Number(key.slice(1)) * 97 + 7);
    setSceneArt(brand ? brandArt : null);
    const z = S[key](brand);
    setSceneArt(null);
    z.c.environment = env;
    z.c.environmentIntensity = 0.22;
    return z;
  })());
  // ตัวละครขยับ 12 ภาพต่อวินาทีแบบเกมยุคเก่า กล้องเลื่อนลื่น
  const step = Math.floor(t * 12 + 1e-6) / 12;
  scene.k.visible = true;
  scene.u(step, mouth(step), cue);
  const [from, [x, y, z], to, fov, alone] = (cams ?? scene.cams)(cue)
    .filter(([at]) => t >= at || at === 0)
    .at(-1);
  if (alone) scene.k.visible = false;
  const { width: W, height: H } = canvas,
    q = t - from;
  const cam = new T.PerspectiveCamera(fov, W / H, 0.05, 40);
  cam.position.set(x + Math.sin(t * 0.8) * 0.018, y + Math.sin(t * 1.3) * 0.01, z - q * 0.045);
  cam.lookAt(...to);
  renderer.setSize(W, H, false);
  renderer.setClearColor(0, 0);
  renderer.toneMappingExposure = 1.12;
  renderer.render(scene.c, cam);

  const g = canvas.getContext("2d");
  g.drawImage(renderer.domElement, 0, 0, W, H);
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.62);
  v.addColorStop(0, "rgba(4,8,24,0)");
  v.addColorStop(1, "rgba(4,8,24,.5)");
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  const n = grain.getContext("2d"),
    im = n.createImageData(640, 360);
  let r = (Math.floor(t * 15) + 1) * 7919;
  for (let i = 0; i < im.data.length; i += 4) {
    r = (r * 16807) % 2147483647;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = r & 255;
    im.data[i + 3] = 24;
  }
  n.putImageData(im, 0, 0);
  g.imageSmoothingEnabled = false;
  g.globalCompositeOperation = "overlay";
  if (H > W) {
    g.drawImage(grain, 0, 0, 360, 360, 0, 0, W, W);
    g.drawImage(grain, 0, 0, 360, 360, 0, W, W, W);
  } else g.drawImage(grain, 0, 0, W, H);
  g.globalCompositeOperation = "source-over";
  g.imageSmoothingEnabled = true;
};

/** หยดผู้เล่าเรื่องบนสไลด์ พื้นหลังโปร่งใส */
export const drawDrip = (canvas, t, face) => {
  setup();
  narrator ||= (() => {
    const c = new T.Scene(),
      k = drip();
    c.environment = env;
    c.environmentIntensity = 0.55;
    c.add(k);
    lt(c, "#fff3e2", 40, [2, 3, 3], { to: [0, 0.6, 0] });
    lt(c, "#9ab8ff", 24, [-3, 2, -2], { to: [0, 0.6, 0], sh: false });
    const cam = new T.PerspectiveCamera(28, 1, 0.05, 20);
    cam.position.set(0, 0.8, 3.3);
    cam.lookAt(0, 0.66, 0);
    return { c, k, cam };
  })();
  const { c, k, cam } = narrator,
    { width: W } = canvas;
  k.set({ ...face, blink: (t + 1.3) % 2.9 < 0.12 ? 1 : 0 });
  k.rotation.set(0, (face.turn ?? 0.25) + Math.sin(t * 1.4) * 0.12, Math.sin(t * 2.1) * 0.04);
  k.position.y = Math.abs(Math.sin(t * 2.6)) * 0.03;
  k.scale.set(1, 1 + face.mouth * 0.035, 1);
  renderer.setSize(W, W, false);
  renderer.setClearColor(0, 0);
  renderer.toneMappingExposure = 1;
  renderer.render(c, cam);
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, W, W);
  g.drawImage(renderer.domElement, 0, 0, W, W);
};

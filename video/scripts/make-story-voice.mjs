// แต่งเสียงพูดของวิดีโอ Story และคลิปสั้น Short: ตัดช่วงเงียบ เร่งเฉพาะประโยคที่ควรพูดไว ปรับความดังให้เท่ากัน
// แล้ววัดความดังรายเฟรมไว้ขยับปากตัวหยด รันใน video/: node scripts/make-story-voice.mjs
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const RATE = 48000,
  FPS = 30;
const root = fileURLToPath(new URL("..", import.meta.url));
// [เริ่ม, จบ (วินาทีในไฟล์ต้นฉบับ), ความเร็ว, เงียบก่อนพูด, เงียบหลังพูด]
const cuts = [
  [0.16, 4.55, 1, 0.7, 0.45],
  [0.08, 4.44, 1.03, 0.25, 0.35],
  [0.2, 5.24, 1.04, 0.35, 0.45],
  [0.02, 4.9, 1.14, 0.1, 0.25],
  [0.08, 5.05, 1.05, 0.3, 0.55],
  [0.08, 4.72, 1, 0.45, 1.1],
  [0.06, 4.62, 1.05, 0.2, 0.3],
  [0.05, 4.36, 1.14, 0.12, 0.5],
  [0.11, 4.94, 1.06, 0.25, 0.35],
  [0.07, 5.9, 1.16, 0.12, 0.45],
  [0.02, 4.04, 1.14, 0.15, 0.3],
  [0.02, 4.93, 1, 0.25, 0.6],
  [0.05, 4.69, 1.14, 0.15, 0.4],
  [0.09, 5.73, 1.05, 0.3, 0.9],
  [0.02, 5.9, 1.16, 0.15, 0.45],
  [0.1, 5.14, 1, 0.5, 3.2],
];

// คลิปสั้นแนวตั้ง [ประโยคต้นฉบับ, เริ่ม, จบ, ความเร็ว, เงียบก่อนพูด, เงียบหลังพูด] บางประโยคใช้แค่ท่อนเดียว
const shortCuts = [
  [1, 0.16, 4.55, 1.06, 0.12, 0.2],
  [2, 0.08, 4.44, 1.1, 0.1, 0.2],
  [4, 0.02, 4.9, 1.18, 0.05, 0.2],
  [6, 0.08, 4.72, 1.06, 0.2, 0.55],
  [19, 0.06, 5.3, 1.12, 0.1, 0.3],
  [20, 0.06, 4.08, 1.1, 0.08, 0.25],
  [21, 0.06, 4.8, 1.08, 0.08, 0.5],
  [22, 0.06, 4.56, 1.1, 0.1, 0.3],
  [9, 0.11, 4.94, 1.12, 0.1, 0.2],
  [10, 3.4, 5.9, 1.16, 0.1, 0.35],
  [23, 0.06, 2.72, 1, 0.1, 0.75],
  [11, 0.02, 4.04, 1.1, 0.08, 0.7],
  [12, 0.02, 4.93, 1.03, 0.12, 0.4],
  [13, 0.05, 2.62, 1.12, 0.08, 0.3],
  [14, 0.09, 5.73, 1.12, 0.1, 2.1],
  [24, 0.27, 8.8, 1.14, 0.1, 0.5],
  [17, 0.14, 3.7, 1, 0.12, 0.15],
  [18, 0.06, 7.5, 1.1, 0.1, 2.8],
];

/** ยืดหดเวลาโดยเสียงไม่เพี้ยน (WSOLA) */
const stretch = (x, speed) => {
  if (speed === 1) return x;
  const W = 1440,
    H = W / 2,
    K = 480,
    out = new Float32Array(Math.ceil(x.length / speed) + W);
  const win = Float32Array.from({ length: W }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / W));
  let prev = 0;
  for (let k = 0; k * H + W < out.length; k++) {
    const want = Math.round(k * H * speed);
    let best = want;
    if (k) {
      let top = -Infinity;
      for (let d = -K; d <= K; d += 4) {
        const p = want + d;
        if (p < 0) continue;
        let c = 0,
          e = 1e-9;
        for (let i = 0; i < H; i += 4) {
          const b = x[p + i] ?? 0;
          c += (x[prev + H + i] ?? 0) * b;
          e += b * b;
        }
        if (c / Math.sqrt(e) > top) {
          top = c / Math.sqrt(e);
          best = p;
        }
      }
    }
    for (let i = 0; i < W; i++) out[k * H + i] += (x[best + i] ?? 0) * win[i];
    prev = best;
  }
  return out.subarray(0, Math.floor(x.length / speed));
};

const tmp = mkdtempSync(join(tmpdir(), "story-voice-"));
const decode = async (n) => {
  const name = String(n + 1).padStart(2, "0");
  await promisify(execFile)(
    process.execPath,
    [
      join(root, "node_modules/@remotion/cli/remotion-cli.js"),
      "ffmpeg",
      "-y",
      "-loglevel",
      "error",
      "-i",
      join(root, `assets/story-voice/${name}.mp3`),
      "-ac",
      "1",
      "-ar",
      String(RATE),
      join(tmp, `${name}.wav`),
    ],
    { cwd: root },
  );
};
// ประโยค 17 ถึง 24 ใช้เฉพาะคลิปสั้น
const raws = Array.from({ length: 24 }, (_, i) => i);
for (let i = 0; i < raws.length; i += 6) await Promise.all(raws.slice(i, i + 6).map(decode));
const cutLine =
  (prefix) =>
  ([line, from, to, speed, lead, tail], n) => {
    const raw = join(tmp, `${String(line).padStart(2, "0")}.wav`),
      name = prefix + String(n + 1).padStart(2, "0");
    const b = readFileSync(raw),
      at = b.indexOf("data") + 8;
    const src = Float32Array.from({ length: Math.round((to - from) * RATE) }, (_, i) => {
      const p = at + (Math.round(from * RATE) + i) * 2;
      return p + 1 < b.length ? b.readInt16LE(p) / 32768 : 0;
    });
    const x = stretch(src, speed),
      hop = RATE / FPS,
      rms = [];
    for (let i = 0; i < x.length; i += hop) {
      let s = 0;
      for (let k = i; k < Math.min(i + hop, x.length); k++) s += x[k] * x[k];
      rms.push(Math.sqrt(s / hop));
    }
    const loud = rms.filter((v) => v > 0.012),
      level = Math.sqrt(loud.reduce((s, v) => s + v * v, 0) / loud.length),
      gain = 0.13 / level;
    const out = Buffer.alloc(44 + x.length * 2);
    out.write("RIFF", 0);
    out.writeUInt32LE(36 + x.length * 2, 4);
    out.write("WAVEfmt ", 8);
    out.writeUInt32LE(16, 16);
    out.writeUInt16LE(1, 20);
    out.writeUInt16LE(1, 22);
    out.writeUInt32LE(RATE, 24);
    out.writeUInt32LE(RATE * 2, 28);
    out.writeUInt16LE(2, 32);
    out.writeUInt16LE(16, 34);
    out.write("data", 36);
    out.writeUInt32LE(x.length * 2, 40);
    for (let i = 0; i < x.length; i++) {
      const v = x[i] * gain,
        a = Math.abs(v),
        soft = a < 0.6 ? v : Math.sign(v) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35));
      out.writeInt16LE(Math.round(soft * Math.min(1, i / 480, (x.length - i) / 960) * 32000), 44 + i * 2);
    }
    writeFileSync(join(root, `public/story/voice/${name}.wav`), out);
    const peak = [...rms].sort((a, z) => a - z)[Math.floor(rms.length * 0.93)];
    return { line, from, to, speed, lead, frames: Math.round((lead + x.length / RATE + tail) * FPS), mouth: rms.map((v) => +Math.min(1, Math.max(0, v / peak - 0.06)).toFixed(2)) };
  };
const save = (file, prefix, list) => {
  const lines = list.map(cutLine(prefix));
  writeFileSync(join(root, file), JSON.stringify(lines).replaceAll("},{", "},\n{") + "\n");
  console.log(file, "รวม", lines.reduce((s, l) => s + l.frames, 0) / FPS, "วินาที", lines.map((l) => l.frames).join(" "));
};
save(
  "src/story/voice.json",
  "",
  cuts.map((c, i) => [i + 1, ...c]),
);
save("src/story/voice-short.json", "short-", shortCuts);
rmSync(tmp, { recursive: true });

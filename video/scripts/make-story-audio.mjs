// สร้างดนตรีและเสียงประกอบของวิดีโอ Story และคลิปสั้น Short เอง ไม่มีเสียงของผู้อื่น รันใน video/ หลัง make-story-voice.mjs
import { readFileSync, writeFileSync } from "node:fs";

const RATE = 44100,
  TAU = 2 * Math.PI;
let seed = 11;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const save = (name, buf) => {
  const b = Buffer.alloc(44 + buf.length * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + buf.length * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(buf.length * 2, 40);
  for (let i = 0; i < buf.length; i++) b.writeInt16LE(Math.round(Math.tanh(buf[i]) * 32000), 44 + i * 2);
  writeFileSync(new URL(`../public/story/${name}.wav`, import.meta.url), b);
};
/** เติมเสียงลง buf ที่เวลา at ยาว len วินาที */
const add = (buf, at, len, f) => {
  const o = Math.round(at * RATE),
    n = Math.round(len * RATE);
  for (let i = Math.max(0, -o); i < n && o + i < buf.length; i++) buf[o + i] += f(i / RATE) * Math.min(1, (n - i) / 400);
};
const make = (len, f) => {
  const b = new Float32Array(Math.round(len * RATE));
  add(b, 0, len, f);
  return b;
};
const low = (k) => {
  let y = 0;
  return (x) => (y += k * (x - y));
};
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

// เสียงประกอบ
save(
  "pop",
  make(0.16, (t) => 0.8 * Math.sin(TAU * (380 * t + 1500 * t * t)) * Math.min(1, t / 0.003) * Math.exp(-t * 28)),
);
save(
  "tick",
  make(0.08, (t) => 0.7 * (Math.sin(TAU * 2100 * t) + 0.4 * noise()) * Math.exp(-t * 110)),
);
{
  const l = low(0.12);
  save(
    "hit",
    make(0.7, (t) => 1.1 * Math.sin(TAU * (52 * t + 3.4 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 7) + l(noise()) * 0.9 * Math.exp(-t * 30)),
  );
}
{
  const l = low(0.09);
  save(
    "stamp",
    make(0.35, (t) => 0.9 * Math.sin(TAU * (90 * t + 2 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 16) + l(noise()) * 1.4 * Math.exp(-t * 45)),
  );
}
{
  let y = 0;
  save(
    "whoosh",
    make(0.5, (t) => {
      const e = Math.sin((Math.PI * t) / 0.5) ** 2;
      y += (0.02 + 0.22 * e) * (noise() - y);
      return 1.3 * y * e;
    }),
  );
}
{
  const l = low(0.35);
  save(
    "paper",
    make(0.4, (t) => {
      const x = noise();
      return 0.7 * (x - l(x)) * (Math.exp(-(((t - 0.07) / 0.035) ** 2)) + 0.7 * Math.exp(-(((t - 0.22) / 0.06) ** 2)));
    }),
  );
}
{
  const l = low(0.06);
  save(
    "machine",
    make(
      1.6,
      (t) => (0.16 * Math.sign(Math.sin(TAU * (190 + 60 * Math.sin(TAU * 2.4 * t)) * t)) * 0.5 + l(noise()) * 0.7) * Math.min(1, t / 0.05, (1.6 - t) / 0.3) * (0.6 + 0.4 * Math.sin(TAU * 5 * t)),
    ),
  );
}

// ดนตรี: กลางคืนลึกลับถึงฉาก 5 แล้วเข้าจังหวะเต็มวงพร้อมชื่อแบรนด์ในฉาก 6 เงียบอีกครั้งที่คำถามสุดท้าย
const compose = (file, voice) => {
  const lines = JSON.parse(readFileSync(new URL(`../src/story/${voice}.json`, import.meta.url), "utf8"));
  /** n คือเลขประโยคต้นฉบับ ซึ่งคลิปสั้นมีไม่ครบ */
  const find = (n) => lines.findIndex((l) => l.line === n);
  const start = (n) => lines.slice(0, find(n)).reduce((s, l) => s + l.frames, 0) / 30;
  const word = (n, raw) => {
    const l = lines[find(n)];
    return start(n) + l.lead + (raw - l.from) / l.speed;
  };
  const total = lines.reduce((s, l) => s + l.frames, 0) / 30,
    music = new Float32Array(Math.round(total * RATE));
  const drop = word(6, 3.14),
    brk = start(14),
    back = word(14, 4.2),
    calm = find(16) >= 0,
    end = calm ? word(16, 5.4) : word(18, 7.7),
    // Story หรี่ดนตรีก่อนคำถามสุดท้าย คลิปสั้นเล่นจังหวะสดใสต่อจนจบ
    hush = calm ? start(16) : end,
    BEAT = 60 / 112;
  const pluck = (at, note, v, d = 5) =>
    add(music, at, Math.min(2.2, 7 / d), (t) => {
      const f = hz(note);
      return v * (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 6) + 0.12 * Math.sin(TAU * 3 * f * t) * Math.exp(-t * 12)) * Math.min(1, t / 0.005) * Math.exp(-t * d);
    });
  const pad = (at, len, notes, v) =>
    notes.forEach((n, k) =>
      add(music, at, len, (t) => {
        const f = hz(n);
        return v * (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 1.004 * t + k)) * Math.min(1, t / 1.2, (len - t) / 0.9);
      }),
    );
  {
    const l = low(0.012);
    add(music, 0, drop, (t) => l(noise()) * 0.9 * Math.min(1, t / 1.5, (drop - t) / 0.4));
  }
  [
    [45, 52],
    [41, 53],
    [43, 50],
    [40, 52],
  ].forEach((n, i) => pad((i * drop) / 4, drop / 4 + 0.8, [n[0], n[1], n[0] + 12], 0.055));
  const eerie = [76, 72, 71, 69, 76, 77, 71, 68];
  for (let i = 0; i * 1.55 + 0.4 < drop - 1; i++) {
    pluck(i * 1.55 + 0.4, eerie[i % 8], 0.13, 2.6);
    pluck(i * 1.55 + 0.75, eerie[i % 8], 0.05, 2.6);
  }
  add(music, drop - 1.1, 1.1, (t) => noise() * 0.07 * (t / 1.1) ** 2);

  const chords = [
      [48, 64, 67, 72],
      [43, 62, 67, 71],
      [45, 64, 69, 72],
      [41, 65, 69, 72],
    ],
    arp = [1, 3, 2, 3, 1, 2, 3, 2];
  for (let k = 0, at = drop; at < hush - 0.05; k++, at = drop + (k * BEAT) / 2) {
    const c = chords[Math.floor(k / 8) % 4],
      quiet = at >= brk && at < back - 0.05,
      s = k % 8;
    pluck(at, c[arp[s]] + 12, quiet ? 0.08 : 0.12, 7);
    if (s === 0 || s === 3 || s === 6) pluck(at, c[0], quiet ? 0.16 : 0.26, 3.4);
    if (s === 0) pad(at, BEAT * 4 + 0.5, c.slice(1), 0.022);
    if (quiet) continue;
    if (k % 4 === 0) add(music, at, 0.28, (t) => 0.5 * Math.sin(TAU * (48 * t + 2.6 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 13));
    if (k % 4 === 2) {
      const l = low(0.4);
      add(music, at, 0.16, (t) => (l(noise()) * 0.2 + 0.1 * Math.sin(TAU * 190 * t)) * Math.exp(-t * 26));
    }
    if (k % 2 === 1) {
      let p = 0;
      add(music, at, 0.05, (t) => {
        const x = noise(),
          y = x - p;
        p = x;
        return y * 0.045 * Math.exp(-t * 90);
      });
    }
  }
  if (calm) {
    pad(hush, end - hush + 0.6, [45, 57, 64, 69], 0.035);
    [76, 72, 71].forEach((n, i) => pluck(hush + 0.9 + i * 1.5, n, 0.09, 2.2));
  }
  [48, 60, 64, 67, 72].forEach((n, i) => pluck(end + i * 0.07, n, 0.2, 1.8));
  pad(end, total - end, [48, 60, 64, 67], 0.04);
  for (let i = 0; i < RATE; i++) music[music.length - 1 - i] *= i / RATE;
  save(file, music);
  console.log(file, total.toFixed(1), "วินาที เข้าจังหวะที่", drop.toFixed(2));
};
compose("music", "voice");
compose("music-short", "voice-short");

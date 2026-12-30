// สร้างเสียงทั้งหมดของโฆษณาเอง ไม่มีเสียงของผู้อื่น รัน: node scripts/make-audio.mjs
import { writeFileSync } from "node:fs";

const RATE = 44100;
const save = (name, seconds, sample) => {
  const n = Math.round(seconds * RATE), b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample(i / RATE))) * 32000), 44 + i * 2);
  writeFileSync(new URL(`../public/audio/${name}.wav`, import.meta.url), b);
};
const sin = (f, t) => Math.sin(2 * Math.PI * f * t);
const pluck = (f, t, decay) => (t < 0 ? 0 : (sin(f, t) + 0.35 * sin(2 * f, t) + 0.12 * sin(3 * f, t)) * Math.min(1, t / 0.006) * Math.exp(-t * decay));

// เสียงประจำแบรนด์: หยดน้ำ เสียงไล่ขึ้นเร็วๆ
save("drop", 0.4, (t) => 0.75 * Math.sin(2 * Math.PI * (320 * t + (900 * t * t) / 0.36)) * Math.min(1, t / 0.004) * Math.exp(-t * 16));
save("tap", 0.12, (t) => 0.6 * sin(1500, t) * Math.min(1, t / 0.001) * Math.exp(-t * 70));
save("done", 1.4, (t) => 0.28 * [523.25, 659.25, 783.99, 1046.5].reduce((s, f, i) => s + pluck(f, t - i * 0.09, 4), 0));

// ดนตรีพื้น 30 วินาที 96 BPM คอร์ด C - Am - F - G
const BEAT = 60 / 96, chords = [[130.81, 261.63, 329.63, 392], [110, 220, 261.63, 329.63], [87.31, 174.61, 261.63, 349.23], [98, 196, 246.94, 392]];
const notes = [];
for (let k = 0; k * (BEAT / 2) < 28.5; k++) {
  const chord = chords[Math.floor(k / 8) % 4], at = k * (BEAT / 2);
  notes.push([chord[1 + [0, 1, 2, 1, 0, 2, 1, 2][k % 8]] * 2, at, 5, 0.16]);
  if (k % 4 === 0) notes.push([chord[0], at, 2.2, 0.3]);
}
save("music", 30, (t) => notes.reduce((s, [f, at, d, v]) => (t >= at && t - at < 2.5 ? s + v * pluck(f, t - at, d) : s), 0) * Math.min(1, (30 - t) / 2));

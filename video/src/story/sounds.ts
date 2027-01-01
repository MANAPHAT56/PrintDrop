import { cue, FPS, SHORT, shortStarts, starts } from "./timing";

/** ฉาก, วินาทีของคำในไฟล์เสียงต้นฉบับ, ไฟล์ใน public, ความดัง */
const cues: [number, number, string, number][] = [
  [2, 0.7, "story/pop", 0.35], [2, 1.36, "story/pop", 0.35], [2, 3.36, "story/pop", 0.35],
  [4, 0.6, "story/hit", 0.5], [4, 2.1, "story/hit", 0.5], [4, 3.72, "story/hit", 0.55],
  [5, 0.6, "story/tick", 0.3], [5, 1.15, "story/tick", 0.3], [5, 1.7, "story/tick", 0.3], [5, 2.25, "story/tick", 0.3], [5, 2.8, "story/tick", 0.3], [5, 3.35, "story/tick", 0.3], [5, 3.9, "story/tick", 0.3],
  [6, 2.86, "story/whoosh", 0.4], [6, 3.8, "audio/drop", 0.4],
  [7, 2.4, "story/whoosh", 0.18], [7, 3.58, "story/whoosh", 0.18],
  [8, 0.78, "audio/tap", 0.4], [8, 1.1, "audio/tap", 0.4], [8, 1.4, "audio/tap", 0.4], [8, 2, "story/pop", 0.35],
  [9, 2.1, "story/paper", 0.4],
  [10, 0.1, "audio/tap", 0.35], [10, 1.2, "audio/tap", 0.35], [10, 2.4, "audio/tap", 0.35], [10, 4.55, "story/stamp", 0.5],
  [11, 1.34, "story/pop", 0.3], [11, 1.7, "audio/tap", 0.35], [11, 2, "story/pop", 0.3], [11, 2.8, "audio/done", 0.3],
  [12, 1.05, "audio/done", 0.35], [12, 2.42, "story/pop", 0.3], [12, 3.6, "story/whoosh", 0.25],
  [13, 0.1, "story/machine", 0.22], [13, 0.9, "story/stamp", 0.35], [13, 2.05, "story/paper", 0.4],
  [14, 0.32, "story/pop", 0.3], [14, 1.68, "story/pop", 0.3], [14, 2.76, "story/pop", 0.3], [14, 3.95, "story/whoosh", 0.4], [14, 4.8, "audio/drop", 0.35],
  [15, 1.04, "story/pop", 0.35], [15, 1.46, "story/pop", 0.35], [15, 1.88, "story/pop", 0.35], [15, 2.64, "audio/tap", 0.45],
  [16, 0.1, "audio/drop", 0.35], [16, 5.3, "story/whoosh", 0.25], [16, 5.7, "audio/done", 0.35],
];
const place = (list: typeof cues, from: number[], offset: number) =>
  list.map(([scene, raw, file, volume]) => [`${file}.wav`, Math.max(0, from[scene - 1] + Math.round(cue(offset + scene)(raw) * FPS)), volume] as const);
/** [ไฟล์, เฟรมเริ่ม, ความดัง] */
export const sounds = place(cues, starts, 0);

/** คลิปสั้น ใช้ลำดับฉากของคลิปสั้น */
export const shortSounds = place(
  [
    [1, 2.05, "story/whoosh", 0.18], [2, 0.7, "story/pop", 0.35], [2, 1.36, "story/pop", 0.35], [2, 3.36, "story/pop", 0.35],
    [3, 0.6, "story/hit", 0.5], [3, 2.1, "story/hit", 0.5], [3, 3.72, "story/hit", 0.55],
    [4, 2.86, "story/whoosh", 0.4], [4, 3.8, "audio/drop", 0.4], [9, 2.1, "story/paper", 0.4], [10, 4.55, "story/stamp", 0.5],
    [5, 0.6, "story/whoosh", 0.25], [5, 2.85, "audio/tap", 0.4], [5, 3.2, "story/pop", 0.25], [5, 4.05, "audio/tap", 0.45], [5, 4.3, "story/pop", 0.3],
    [6, 0.5, "story/pop", 0.3], [6, 2.05, "audio/tap", 0.45], [6, 2.3, "audio/done", 0.25],
    [7, 0.3, "story/tick", 0.3], [7, 0.6, "story/tick", 0.3], [7, 0.9, "story/tick", 0.3], [7, 1.3, "story/pop", 0.35], [7, 3.25, "audio/tap", 0.45], [7, 3.7, "audio/done", 0.3],
    [8, 1.15, "story/whoosh", 0.2], [8, 2, "story/whoosh", 0.2], [8, 3.25, "story/pop", 0.35], [8, 4.1, "audio/tap", 0.45],
    [11, 0.1, "story/whoosh", 0.2], [11, 1.45, "audio/tap", 0.45], [11, 1.8, "audio/done", 0.35],
    [12, 0.55, "audio/tap", 0.45], [12, 1.55, "audio/tap", 0.4], [12, 2.15, "audio/tap", 0.4], [12, 3.6, "audio/tap", 0.45], [13, 1.05, "audio/done", 0.35], [13, 2.42, "story/pop", 0.3],
    [14, 0.1, "story/machine", 0.22], [14, 0.9, "story/stamp", 0.35], [14, 2.05, "story/paper", 0.4],
    [15, 0.32, "story/pop", 0.3], [15, 1.68, "story/pop", 0.3], [15, 2.76, "story/pop", 0.3], [15, 3.95, "story/whoosh", 0.4], [15, 4.8, "audio/drop", 0.35],
    [16, 1.04, "story/pop", 0.3], [16, 1.92, "story/pop", 0.3], [16, 2.96, "story/pop", 0.3], [16, 4.08, "story/pop", 0.3], [16, 4.95, "story/whoosh", 0.35], [16, 6.4, "story/pop", 0.35], [16, 7.44, "story/pop", 0.35],
    [17, 1.15, "story/whoosh", 0.18], [17, 2.12, "story/whoosh", 0.18],
    [18, 0.3, "story/pop", 0.3], [18, 1.12, "story/pop", 0.35], [18, 3.7, "story/whoosh", 0.18], [18, 4.48, "audio/done", 0.35], [18, 5.9, "story/paper", 0.4], [18, 7.9, "story/whoosh", 0.25], [18, 8.1, "audio/done", 0.35],
  ],
  shortStarts,
  SHORT,
);

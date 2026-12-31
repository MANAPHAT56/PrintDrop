export type Face = { mouth: number; worry?: number; wide?: number; look?: number; turn?: number };
type Point = [number, number, number];
/** [วินาทีที่ตัด, ตำแหน่งกล้อง, จุดที่มอง, มุมรับภาพ, ซ่อนหยดเมื่อบังภาพ] */
export type Cams = (cue: (raw: number) => number) => [number, Point, Point, number, boolean?][];
export function drawScene(canvas: HTMLCanvasElement, key: string, t: number, mouth: (t: number) => number, cue: (raw: number) => number, cams?: Cams): void;
export function drawDrip(canvas: HTMLCanvasElement, t: number, face: Face): void;

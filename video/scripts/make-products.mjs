// สร้างภาพและวิดีโอสินค้าตัวอย่างของเว็บจากโมเดลใน src/products รันใน video/: node scripts/make-products.mjs
import { execFile } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const root = fileURLToPath(new URL("..", import.meta.url)),
  art = join(root, "../apps/web/public/art"),
  tmp = mkdtempSync(join(tmpdir(), "products-"));
const remotion = (...args) => promisify(execFile)(process.execPath, [join(root, "node_modules/@remotion/cli/remotion-cli.js"), ...args, "--gl=angle", "--concurrency=2", "--timeout=90000", "--log=error"], { cwd: root });
// ชื่อไฟล์เรียงตาม PRODUCTS หนึ่งเฟรมต่อหนึ่งภาพ
const names = [...readFileSync(join(root, "src/products/models.js"), "utf8").split("export const PRODUCTS")[1].matchAll(/^ {2}\["([a-z0-9-]+)"/gm)].map((m) => m[1]);
mkdirSync(art, { recursive: true });
await Promise.all([
  remotion("render", "Products", join(tmp, "img"), "--sequence", "--image-format=jpeg", "--jpeg-quality=86"),
  (async () => {
    for (const n of ["printdrop-tee", "rabbit-pilot", "drop-knight"]) await remotion("render", "ProductClip", join(art, `clip-${n}.mp4`), `--props=${JSON.stringify({ name: n })}`, "--muted", "--crf=26");
  })(),
]);
const files = readdirSync(join(tmp, "img")).sort();
if (files.length !== names.length) throw new Error(`ได้ภาพ ${files.length} แต่มีชื่อ ${names.length}`);
files.forEach((f, i) => copyFileSync(join(tmp, "img", f), join(art, `${names[i]}.jpg`)));
rmSync(tmp, { recursive: true });
console.log("สร้างแล้ว", names.length, "ภาพ และ 3 วิดีโอ");

# วิดีโอโฆษณา PrintDrop

ทำด้วย Remotion แยกจาก npm workspace ของระบบจริง มีสามคลิป

- `Teaser` คลิป "เร็วๆ นี้" ชวนดีไซเนอร์ลงชื่อ แนวตั้ง 1080×1920 ยาว 30 วินาที
- `Story` วิดีโอพรีเซนต์ระบบ แนวนอน 1920×1080 ยาว 88 วินาที 16 ฉาก สลับอนิเมชัน 3D กับสไลด์ มีหยดเป็นผู้เล่าเรื่อง
- `Short` ฉบับสั้นของ Story แนวตั้ง 1080×1920 ยาว 58 วินาที 12 ฉาก

| คำสั่ง (รันใน `video/`) | ทำอะไร |
|---|---|
| `npm install` | ติดตั้งครั้งแรก |
| `npm run dev` | เปิด Remotion Studio เพื่อดูและแก้ |
| `npm run lint` | ตรวจ ESLint และ TypeScript |
| `npx remotion render Teaser out/printdrop-teaser.mp4` | สร้าง MP4 (โฟลเดอร์ `out/` ไม่เข้า Git) |
| `npx remotion render Story out/printdrop-story.mp4 --gl=angle --concurrency=3 --timeout=120000 --crf=24` | สร้าง MP4 ของ Story ฉาก 3D ต้องใช้การ์ดจอ ถ้าขาด `--gl=angle` จะช้ามาก |
| `npx remotion render Short out/printdrop-short.mp4 --gl=angle --concurrency=3 --timeout=120000 --crf=24` | สร้าง MP4 ของ Short |
| `node scripts/make-audio.mjs` | สร้างดนตรีและเสียงประกอบของ Teaser ใหม่ |
| `node scripts/make-story-voice.mjs` | ตัดและเร่งเสียงพูดของ Story และ Short แล้ววัดความดังไว้ขยับปาก |
| `node scripts/make-story-audio.mjs` | สร้างดนตรีและเสียงประกอบของ Story และ Short ต้องรันหลังแก้เสียงพูด |
| `npx remotion still ShortCover out/printdrop-short-cover.png --gl=angle` | สร้างภาพปกของ Short (ของ Story ใช้ `StoryCover`) แก้ข้อความใน `src/story/Cover.tsx` |

## Teaser

- ช่องทางลงชื่อคือ LINE OA `@779xnpix` แก้ได้ที่ `contact` ใน `src/Root.tsx`
- ภาพใน `public/screens` จับจากหน้าเว็บจริงด้วยข้อมูลตัวอย่าง ถ้าหน้าเว็บเปลี่ยนต้องจับใหม่
- แถบยอดจองในฉาก 5 วาดตาม `Meter` ของเว็บเพื่อให้ขยับและอ่านได้ ถ้าเว็บเปลี่ยนต้องแก้ `src/scenes/Goal.tsx`
- ภาพแมวใช้สัญญา CC BY 2.0 ของ Creative Tools ต้องคงเครดิตในฉากจบ และใส่ในคำบรรยายโพสต์พร้อมลิงก์ภาพ https://www.flickr.com/photos/creative_tools/9672622109/ และสัญญา https://creativecommons.org/licenses/by/2.0/
- ดนตรีและเสียงประกอบสร้างจาก `scripts/make-audio.mjs` ไม่ได้ใช้เสียงของผู้อื่น
- เสียงพากย์อยู่ใน `public/audio/voice` สร้างด้วย ElevenLabs (Eleven v4, เสียง TJ Chen) หนึ่งไฟล์ต่อหนึ่งประโยค `6-cta.wav` ตัดช่วงเงียบให้สั้นลง แก้ข้อความบนจอแล้วต้องสร้างเสียงประโยคนั้นใหม่

## Story

- บทและคำบรรยายอยู่ใน `src/story/timing.ts` ฉาก 3D ใน `src/story/three/scenes.js` สไลด์ใน `src/story/slides.tsx`
- เวลาในโค้ดอ้างวินาทีของคำในไฟล์เสียงต้นฉบับ ความยาวฉากจึงปรับตามเสียงเอง ถ้าสร้างประโยคใหม่ต้องแก้เวลาของประโยคนั้นใน `timing.ts`, `sounds.ts`, ฉาก และช่วงตัดใน `make-story-voice.mjs`
- เสียงต้นฉบับอยู่ใน `assets/story-voice` สร้างด้วย ElevenLabs (Eleven v4, เสียง Bamboo)
- โมเดล ลายเสื้อ ฉาก ดนตรี และเสียงประกอบสร้างเองทั้งหมด วาดด้วย three.js (สัญญา MIT) ชื่อลายเสื้อ "Moon Hop" เป็นชื่อสมมติ ยังไม่ได้ตรวจเครื่องหมายการค้า
- จ้างผลิตต้องมีคำว่า "เร็ว ๆ นี้" และข้อความว่า PrintDrop ไม่ได้ถือเงินและไม่คุ้มครองการคืนเงิน จนกว่าจะเปิดใช้จริง
- สนใจซื้อต้องแสดงแยกจากยอดที่จ่ายจริง

## Short

- ใช้เสียงต้นฉบับ โมเดล และฉาก 3D ชุดเดียวกับ Story ยกเว้นประโยค 17 และ 18 ที่ใช้เฉพาะคลิปนี้ แก้ที่ Story แล้วต้องตรวจ Short ด้วย
- มุมกล้องแนวตั้งและสไลด์อยู่ใน `src/story/Short.tsx` ช่วงตัดเสียงอยู่ใน `shortCuts` ของ `make-story-voice.mjs`
- เว้นขอบล่างราว 400 พิกเซลให้ปุ่มและคำบรรยายของแอป อย่าวางข้อความสำคัญต่ำกว่านั้น

- ท้ายคลิปชวนกดติดตาม กดไลก์ และคอมเมนต์ "สนใจ" แล้วบอกว่าจะส่งข้อมูลให้ ทีมงานต้องตอบกลับเอง ยังไม่มีระบบส่งอัตโนมัติ

## กฎของทุกคลิป

- คงคำว่า "เสียงพากย์สร้างด้วย AI" ในฉากจบ
- ห้ามอ้างยอดขายหรือรีวิว และคงคำว่า "ภาพและตัวเลขตัวอย่าง" ไว้จนกว่าจะใช้ข้อมูลจริง

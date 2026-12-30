# วิดีโอโฆษณา PrintDrop

คลิป "เร็วๆ นี้" ชวนดีไซเนอร์ลงชื่อ แนวตั้ง 1080×1920 ยาว 30 วินาที ทำด้วย Remotion แยกจาก npm workspace ของระบบจริง

| คำสั่ง (รันใน `video/`) | ทำอะไร |
|---|---|
| `npm install` | ติดตั้งครั้งแรก |
| `npm run dev` | เปิด Remotion Studio เพื่อดูและแก้ |
| `npm run lint` | ตรวจ ESLint และ TypeScript |
| `npx remotion render Teaser out/printdrop-teaser.mp4` | สร้าง MP4 (โฟลเดอร์ `out/` ไม่เข้า Git) |
| `node scripts/make-audio.mjs` | สร้างดนตรีและเสียงประกอบใหม่ |

- ช่องทางลงชื่อคือ LINE OA `@779xnpix` แก้ได้ที่ `contact` ใน `src/Root.tsx`
- ภาพใน `public/screens` จับจากหน้าเว็บจริงด้วยข้อมูลตัวอย่าง ถ้าหน้าเว็บเปลี่ยนต้องจับใหม่
- แถบยอดจองในฉาก 5 วาดตาม `Meter` ของเว็บเพื่อให้ขยับและอ่านได้ ถ้าเว็บเปลี่ยนต้องแก้ `src/scenes/Goal.tsx`
- ภาพแมวใช้สัญญา CC BY 2.0 ของ Creative Tools ต้องคงเครดิตในฉากจบ และใส่ในคำบรรยายโพสต์พร้อมลิงก์ภาพ https://www.flickr.com/photos/creative_tools/9672622109/ และสัญญา https://creativecommons.org/licenses/by/2.0/
- ดนตรีและเสียงประกอบสร้างจาก `scripts/make-audio.mjs` ไม่ได้ใช้เสียงของผู้อื่น
- เสียงพากย์อยู่ใน `public/audio/voice` สร้างด้วย ElevenLabs (Eleven v4, เสียง TJ Chen) หนึ่งไฟล์ต่อหนึ่งประโยค `6-cta.wav` ตัดช่วงเงียบให้สั้นลง แก้ข้อความบนจอแล้วต้องสร้างเสียงประโยคนั้นใหม่
- คงคำว่า "เสียงพากย์สร้างด้วย AI" ในฉากจบ
- ห้ามอ้างยอดขายหรือรีวิว และคงคำว่า "ภาพและตัวเลขตัวอย่าง" ไว้จนกว่าจะใช้ข้อมูลจริง

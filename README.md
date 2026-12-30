# PrintDrop

แพลตฟอร์มพรีออเดอร์ฟิกเกอร์ ของสะสมพิมพ์ 3D และเสื้อผ้า มีสามส่วน
- ระบบจริงตาม `STACK.md` อยู่ใน `apps/` และ `packages/`
- mockup (`index.html`, `css/`, `js/`) เก็บไว้เป็นต้นแบบหน้าจอ
- วิดีโอโฆษณา (`video/`) ทำด้วย Remotion ติดตั้งและรันแยกจากระบบจริง ดู `video/README.md`

## รันระบบจริงในเครื่อง
ต้องมี Node.js 22.19 ขึ้นไป หรือใช้ Docker ตามหัวข้อถัดไป

1. `npm install`
2. คัดลอก `apps/api/.env.example` เป็น `apps/api/.env`
3. terminal แรก `npm run db` (PostgreSQL พอร์ต 5433 เปิดค้างไว้)
4. ครั้งแรก `npm run db:setup` สร้างตารางและใส่ข้อมูลตัวอย่าง
5. terminal ที่สอง `npm run dev:api` (พอร์ต 4000 แก้โค้ด API แล้วต้องเปิดใหม่)
6. terminal ที่สาม `npm run dev:web` แล้วเปิด http://localhost:3100

หน้าเข้าสู่ระบบมีบัญชีตัวอย่างทุกบทบาท บัญชีผู้ซื้อกด "เริ่มเป็นดีไซเนอร์" เพื่อโพสต์ผลงานได้ วงจรที่ลองได้: ดีไซเนอร์โพสต์ → ทีมงานอนุมัติ → ร้านเสนอราคา → ดีไซเนอร์เปิดจอง → ผู้ซื้อจ่ายจำลอง → ทีมงานปิดรับจอง (หรือรอระบบปิดเองเมื่อถึงวันปิด) → ร้านผลิตและใส่เลขพัสดุ → ผู้ซื้อรีวิว

| คำสั่ง | ทำอะไร |
|---|---|
| `npm test` | test ของ API กับ PostgreSQL ชั่วคราว ไม่แตะข้อมูลที่ใช้พัฒนา |
| `npm run build` | build shared, api และ web พร้อมตรวจ TypeScript |

## รันด้วย Docker
### development
```
docker compose -f docker-compose.dev.yml up --build --watch
```
- เว็บ http://localhost:3200 และ API http://localhost:4200 เปลี่ยน port ได้ด้วย `WEB_PORT` และ `API_PORT`
- สร้างตารางและข้อมูลตัวอย่างให้เอง ฐานข้อมูลแยกจาก `npm run db`
- `--watch` ส่งโค้ดที่แก้เข้า container ให้ทันที ส่วน schema, `packages/shared` และ package จะ build ใหม่
- หยุดด้วย `docker compose -f docker-compose.dev.yml down` ข้อมูลยังอยู่ ถ้าเติม `-v` ข้อมูลจะถูกลบ

### production
1. คัดลอก `docker/.env.example` เป็น `docker/.env` แล้วใส่ค่าจริง
2. `docker compose --env-file docker/.env -f docker-compose.prod.yml up -d --build`

- ใช้ฐานข้อมูลใน `DATABASE_URL` ถ้าจะใช้ PostgreSQL ในชุดนี้ให้เติม `--profile local-db` ก่อน `up`
- เปิดเว็บที่ `127.0.0.1:8080` ต้องมี reverse proxy ที่มี HTTPS อยู่ข้างหน้า ส่วน API ไม่เปิดออกนอก
- ไม่มีข้อมูลตัวอย่าง login จำลอง และการจ่ายเงินจำลอง ตอนนี้จึงดูหน้าเว็บได้แต่ยังเข้าสู่ระบบไม่ได้ จนกว่าจะทำหน้า login ของ Supabase

## โครงสร้างระบบจริง
```
packages/shared     กฎ ค่าคงที่ และรูปแบบข้อมูลที่ web กับ api ใช้ร่วมกัน
apps/api            NestJS หนึ่งโฟลเดอร์ต่อหนึ่งโดเมน
  prisma/           schema และ migration
  src/seed.ts       ข้อมูลตัวอย่าง ถ้ามีข้อมูลเดิมจะเติมเฉพาะคำสั่งซื้อตัวอย่างของแต่ละ role หนึ่งครั้ง
  test/             test
docker/             Dockerfile ของ dev และ prod กับตัวอย่าง .env
apps/web            Next.js
  app/              route
  features/         ส่วนของแต่ละโดเมน
  components/ui/    ส่วนที่ใช้ซ้ำ
  lib/              เรียก API และ server action
  styles/tokens.css สีและฟอนต์ตาม DESIGN.md
```

## ภาพตัวอย่าง
ภาพใน `apps/web/public/art/` ใช้ทดสอบหน้าตาเท่านั้น งานพิมพ์ 3D ถ่ายโดย Creative Tools (CC BY 2.0) เสื้อยืด (`tee`, `tee-2`) โดย THOR (CC BY 2.0) เพิ่มลายหยดน้ำของเราเอง และแจ็กเก็ต (`jean`) โดย NikosLikomitros (CC0)
- ต้องคงหน้า `/credits` ไว้ตราบที่ยังใช้ภาพชุดนี้ และเพิ่มรายการเมื่อเพิ่มภาพ
- `cat-2`, `cat-3`, `monster-2`, `monster-3` ตัดมุมใกล้จากภาพเดิม ใช้ลองโพสต์หลายภาพ
- `clip-*.mp4` คือวิดีโอตัวอย่างที่สร้างจากภาพแมว มอนสเตอร์ และเสื้อยืดชุดนี้
- สัญญาครอบคลุมภาพถ่าย ไม่ได้ยืนยันสิทธิ์ในตัวแบบ 3D ต้องเปลี่ยนเป็นภาพผลงานจริงของดีไซเนอร์ก่อนเปิดขาย

## กฎการแก้ระบบจริง
- กฎธุรกิจและรูปแบบข้อมูลเข้าใส่ `packages/shared` แล้วตรวจซ้ำที่ API เสมอ
- ยอดจองคำนวณจากคำสั่งซื้อที่จ่ายแล้วทุกครั้ง ห้ามเก็บเป็นตัวนับแยก
- เงินเก็บเป็นสตางค์ (จำนวนเต็ม) และคำนวณยอดที่ API
- งานที่แตะยอดจองหรือการปิดรับจองต้องล็อกแคมเปญก่อน (`lockCampaign`)
- หน้าเว็บเรียก API จากฝั่ง server ผ่าน `lib/api.ts` เท่านั้น
- แก้ `schema.prisma` แล้วต้องเพิ่ม migration ใหม่ ห้ามแก้ migration เดิม

## การทำงานกับ Git
AI agent เริ่มที่ `AGENTS.md` (รวมการอ่าน `IDEA.md`) และอ่าน `AI_GIT_WORKFLOW.md` ก่อน commit หรือ push

# Mockup
เปิด `index.html` ได้เลย (แตก zip ทั้งโฟลเดอร์ก่อน) ไม่ต้อง build และไม่ต้องมี server

## โครงสร้าง mockup
```
index.html          โครงหน้า และลำดับการโหลดไฟล์
css/
  tokens.css        สี ฟอนต์ ระยะ (แหล่งเดียว)
  base.css          ค่าพื้นฐานของ element
  layout.css        grid, nav, footer
  components/       ส่วนที่ใช้ซ้ำหลายหน้า
  pages/            สไตล์เฉพาะหน้า
js/
  core/             namespace, router, จัดการคลิก
  components/       ฟังก์ชันสร้าง UI ที่ใช้ซ้ำ
  data/             ข้อมูลตัวอย่าง (แหล่งเดียว)
  views/            หน้าเนื้อหาคงที่ แยกตามโดเมน
  features/         หน้าที่มีการโต้ตอบ
  main.js           จุดเริ่มต้น
```

## กฎการแก้ mockup
- สีอ้างผ่าน token ใน `css/tokens.css` (ยกเว้นภาพ SVG ตัวอย่าง)
- สไตล์ใช้หลายหน้าใส่ `components/` ใช้หน้าเดียวใส่ `pages/`
- ข้อมูลใหม่ใส่ `js/data/` ไม่เขียนปนใน feature
- ปุ่มที่ทำงานใช้ `data-action` แล้วลงทะเบียนใน `App.actions`
- ฟอร์มที่ทำงานใช้ `<form data-submit>` แล้วลงทะเบียนใน `App.submits`
- หน้าที่ขึ้นกับข้อมูลลงทะเบียนใน `App.routes[id]` รับรหัสจากลิงก์ เช่น `#product/cat-pilot` ส่วนย่อยในหน้าอื่นใช้ `App.live` กับ `data-live`
- เปลี่ยนข้อมูลแล้วเรียก `App.refresh()` และข้อความจากผู้ใช้ต้องผ่าน `App.ui.esc` ก่อนแสดง
- หน้าใหม่ใช้ `App.view(id, html)` และเพิ่มลิงก์ใน `js/data/navigation.js`
- ลำดับ `<link>` และ `<script>` ใน `index.html` มีผล: core → components → data → views → features → main

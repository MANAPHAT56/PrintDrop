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

ส่วนที่ปิดไว้เปิดลองในเครื่องได้โดยตั้งค่าเป็น `true` ให้ตรงกันทั้ง `apps/api/.env` และ `apps/web/.env` แล้วเปิด API กับเว็บใหม่
- `ENABLE_HIRE` แถบจ้างผลิต
- `ENABLE_PREMIUM` ของพรีเมียม

ถ้ามีฐานข้อมูลเดิมอยู่ ให้รัน `npm run db:setup` อีกครั้งเมื่อมี migration ใหม่

## เปิด login ด้วย Google
login ผ่าน Supabase Auth ใช้แค่ส่วน Auth ได้ ไม่ต้องย้ายฐานข้อมูล ถ้าไม่ตั้งค่า ปุ่ม Google จะไม่ขึ้นและยังใช้บัญชีตัวอย่างได้ตามเดิม

1. สร้างโปรเจกต์ที่ supabase.com
2. Google Cloud Console → Google Auth Platform → Clients → Create เลือก Web application
   - Authorized JavaScript origins: `http://localhost:3100` และโดเมนจริง
   - Authorized redirect URIs: คัดลอก Callback URL จากหน้า Google ใน Supabase (`https://<project>.supabase.co/auth/v1/callback`)
   - Data Access: `openid`, `userinfo.email`, `userinfo.profile`
   - ระหว่างที่แอปยังเป็นโหมด Testing ให้เพิ่มอีเมลผู้ทดสอบที่ Audience
3. Supabase → Authentication → Providers → Google เปิดใช้ แล้วใส่ Client ID และ Client Secret (อยู่ที่ Supabase เท่านั้น ห้ามใส่ในโปรเจกต์) และปิด Email เพราะเว็บไม่ได้ใช้
4. Supabase → Authentication → URL Configuration เพิ่ม `http://localhost:3100/auth/callback` และ `https://<โดเมนจริง>/auth/callback` ใน Redirect URLs
5. ใส่ `SUPABASE_URL` ใน `apps/api/.env` และใส่ `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SITE_URL` ใน `apps/web/.env` แล้วเปิด API กับเว็บใหม่

สมาชิกใหม่เป็นผู้ซื้อเสมอ ทีมงานคนแรกต้องตั้งในฐานข้อมูลเอง หลังคนนั้น login แล้วหนึ่งครั้ง: `UPDATE "User" SET role = 'ADMIN' WHERE id = '<User UID จาก Supabase>';`

## เปิดใช้ Stripe
ถ้าไม่ตั้งค่า ระบบใช้การจ่ายเงินจำลองตามเดิม ให้เริ่มจากโหมดทดสอบ (sandbox) ก่อน ซึ่งไม่ตัดเงินจริง

1. Stripe Dashboard → Settings → Payment methods เปิด Cards และ PromptPay (บัญชี Stripe ต้องเป็นของไทย)
2. ติดตั้ง Stripe CLI แล้วรัน `stripe login` ตามด้วย `stripe listen --forward-to localhost:3100/webhooks/stripe` เปิดค้างไว้ จะได้ค่า `whsec_...`
3. ใน `apps/api/.env` ใส่ `STRIPE_SECRET_KEY` (`sk_test_...`), `STRIPE_WEBHOOK_SECRET`, `SITE_URL=http://localhost:3100` และเปลี่ยน `ENABLE_MOCK_PAYMENTS=false`
4. รัน `npm run db:setup` หนึ่งครั้งเพราะมี migration ใหม่ แล้วเปิด API ใหม่
5. จองสินค้าแล้วจ่ายด้วยบัตรทดสอบ `4242 4242 4242 4242`

บน production ใส่ key จริงใน `docker/.env` แล้วสร้าง webhook ใน Stripe ชี้มาที่ `https://<โดเมนจริง>/webhooks/stripe` เลือกเหตุการณ์
`checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `refund.created`, `refund.updated`, `refund.failed`

ถ้าใช้ restricted key ต้องให้สิทธิ์เขียน Checkout Sessions และ Refunds และอ่าน PaymentIntents, Charges และ Balance transactions ก่อนรับเงินจริงต้องทำช่องค่าส่งและตรวจข้อกฎหมายให้เสร็จก่อน (ดู `STACK.md` และ `IDEA.md`)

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
- ไม่มีข้อมูลตัวอย่าง login จำลอง และการจ่ายเงินจำลอง เข้าสู่ระบบด้วย Google เท่านั้น และรับจองได้เมื่อใส่ค่า Stripe ครบเท่านั้น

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

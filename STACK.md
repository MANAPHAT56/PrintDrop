# Tech stack สำหรับ MVP
| ส่วน | ใช้ |
|---|---|
| Frontend | Next.js + TypeScript + Tailwind บน Cloudflare Workers (OpenNext) |
| Backend | NestJS (REST) บน Railway / Render / Fly.io |
| Database | PostgreSQL (Supabase) + Prisma |
| Auth | Supabase Auth ให้ NestJS ตรวจ JWT และ Role |
| ไฟล์ STL และรูป | Cloudflare R2 แยก bucket สาธารณะกับ private |
| ชำระเงิน | MockPaymentProvider |

## สถานะการทำ
| ส่วน | ตอนนี้ | ที่เหลือ |
|---|---|---|
| Frontend | Next.js 16, TypeScript, Tailwind 4 | OpenNext และ deploy ขึ้น Workers |
| Backend | NestJS 12 | เลือกที่ deploy |
| Database | Prisma 7 กับ PostgreSQL 17 ในเครื่อง | สร้าง Supabase แล้วเปลี่ยน `DATABASE_URL` |
| Auth | API ตรวจ JWT และ Role มีโค้ดตรวจของ Supabase แต่ยังไม่ได้ลองกับโปรเจกต์จริง ในเครื่องใช้ login จำลอง | หน้าสมัครและ login ของ Supabase |
| ไฟล์ | รูปและวิดีโอสาธารณะเก็บในเครื่อง (`ImageStorage`, `VideoStorage`) และไฟล์ผลิตส่วนตัว (`ProductionStorage`) พร้อมข้อตกลงและประวัติการโหลด | R2 และ signed URL |
| ชำระเงิน | MockPaymentProvider | ผู้ให้บริการจริงและ endpoint รับ webhook |
| ป้องกันเว็บ | ยังไม่มี rate limiting | WAF, rate limiting, Turnstile |

- Role เชื่อจากตาราง `User` เท่านั้น ไม่เชื่อ metadata ใน JWT
- ผู้ซื้อเป็นดีไซเนอร์ได้เอง (`POST /me/designer`) ดีไซเนอร์มีสิทธิ์ของผู้ซื้อครบ ส่วนการเป็นร้านต้องให้ทีมงานอนุมัติใบสมัคร
- API ไม่ยอมเปิดเมื่อ `NODE_ENV=production` แล้วยังเปิด login หรือการจ่ายเงินจำลอง และเมื่อไม่เปิดการจ่ายเงินจำลองจะไม่รับจอง

## Docker
- `docker-compose.dev.yml` กับ `docker/Dockerfile.dev` ใช้พัฒนา มี login และการจ่ายเงินจำลอง เปิด port เฉพาะในเครื่อง
- `docker-compose.prod.yml` กับ `docker/Dockerfile.prod` แยก image เป็น migrate, api และ web รันด้วยผู้ใช้ที่ไม่ใช่ root และไม่เปิดของจำลอง
- ที่อยู่ API ของ `/files` ถูกฝังตอน build เว็บ (`API_URL` ใน `docker/Dockerfile.prod`)
- ใช้ Docker ไม่ได้แปลว่าเปลี่ยนแผน deploy ด้านบน

## Cloudflare
- DNS, CDN, SSL, WAF และ rate limiting หน้าเว็บกับ API
- R2: NestJS ตรวจสิทธิ์และ NDA ก่อนออก signed URL อายุสั้น และบันทึก log
- Turnstile: สมัครสมาชิก login รายงาน และฟอร์มติดต่อ

## โมดูล NestJS
auth, designs, shops, campaigns, orders, payments, reviews, files, reports, clips, production, premium
(users อยู่ใน auth และโปรไฟล์อยู่ใน designs ส่วน quotes อยู่ใน shops)

## ชำระเงินจำลอง
- interface `PaymentProvider`: createPayment, refund, handleWebhook
- MVP ใช้ MockPaymentProvider (สำเร็จ / ไม่สำเร็จ) เปลี่ยนเป็น Opn หรือ Stripe ภายหลัง
- ห้ามเปิดรับเงินจริงขณะใช้ mock และต้องปิดปุ่มจำลองบน production

## ปิดจองอัตโนมัติ
- `CampaignsService` ตรวจตอน API เริ่มทำงานและทุก 1 นาที ปิดแคมเปญที่เลย `closesAt` ด้วยกฎเดียวกับ `POST /campaigns/:id/close` ของทีมงาน
- รันหลายเครื่องได้เพราะล็อกแถวแคมเปญก่อนปิด รายการที่คืนเงินไม่สำเร็จจะลองใหม่ในรอบถัดไป
- API ต้องเปิดค้างไว้ ถ้าที่ deploy พัก API เมื่อไม่มีคนใช้ การปิดจองจะช้าจนกว่า API จะตื่น

## จัดส่ง
- `GET /campaigns/:id/shipments?page=` เฉพาะร้านเจ้าของงาน หน้าละ 20 รายการ ส่งที่อยู่เฉพาะสถานะ PRODUCTION และ SHIPPING
- `PUT /orders/:id/shipment` ใส่หรือแก้เลขพัสดุได้เฉพาะสถานะ SHIPPING และคำสั่งซื้อที่ PAID รายการที่ขอคืนเงินอยู่ส่งไม่ได้
- `POST /orders/:id/refund-reject` ทีมงานไม่อนุมัติคืนเงินพร้อมเหตุผล คำสั่งซื้อกลับเป็น PAID และผู้ซื้อยื่นขอใหม่ได้
- เลื่อนเป็น COMPLETED ได้เมื่อคำสั่งซื้อ PAID มีเลขพัสดุครบ และไม่มีคำขอคืนเงินค้างในรายการที่ยังไม่ส่ง

## คะแนนร้าน
- รีวิวได้เฉพาะคำสั่งผลิตที่ส่งมอบแล้ว หนึ่งรีวิวต่อหนึ่งงาน
- เจ้าของผลงานและร้านที่ผลิตงานนั้นจองและรีวิวงานนั้นไม่ได้ ตรวจที่ API ทั้งตอนสร้างคำสั่งซื้อและตอนรีวิว
- บัญชีทีมงาน (ADMIN) จองสินค้าไม่ได้ `POST /orders` ตอบ 403
- รีวิวมีสองคะแนน: ผลงาน (ขึ้นโปรไฟล์ดีไซเนอร์) และร้านผลิต
- อันดับคะแนน = (เฉลี่ย × จำนวนรีวิว + 4.5 × 10) / (จำนวนรีวิว + 10)
- ยอดนิยม = จำนวนงานสำเร็จ

## ร้านสนใจผลิต
- เก็บใน `ProductionInterest` แยกจาก `Interest` และไม่ใช่ใบเสนอราคา บัญชีร้านกดสนใจซื้อไม่ได้
- `PUT`/`DELETE /designs/:id/production-interest` เฉพาะร้านที่ยืนยันแล้ว กดได้ในขั้น VALIDATION (ขั้นแรกของทุกโพสต์) ส่วน PLANNING ใช้ `POST /designs/:id/quotes`
- รายชื่อร้านส่งใน `GET /designs/mine` เท่านั้น ข้อมูลสาธารณะมีแค่ `viewerShop` ซึ่งเป็นสถานะของร้านที่เปิดดูเอง

## แก้ไขและลบโพสต์
- `PUT /designs/:id` และ `DELETE /designs/:id` เฉพาะเจ้าของ และเฉพาะสถานะใน `EDITABLE_STATUSES`
- `images` 1 ถึง 10 รายการ เป็น `imageKey` ที่อัปโหลดแล้ว หรือ URL ภาพเดิมของโพสต์นั้นตอนแก้ ภาพแรกเก็บใน `imageUrl` ที่เหลือใน `moreImages` หน้าเว็บอัปโหลดทีละภาพผ่าน `POST /files/images`
- แก้แล้ว `moderation` กลับเป็น PENDING และ `revision` เพิ่ม ทีมงานต้องส่ง `revision` ที่เห็นตอนตรวจ
- ลบคือเปลี่ยน `moderation` เป็น REMOVED ข้อมูลและไฟล์ภาพยังอยู่เป็นหลักฐาน
- `GET /designs/mine?page=` หน้าละ 5 รายการ

## รายการคำสั่งซื้อของทีมงาน
- `GET /orders/all?status=&page=` เฉพาะทีมงาน หน้าละ 20 รายการ ไม่ส่งที่อยู่ผู้ซื้อ หน้าเว็บคือ `/studio/orders`

## รายงาน
- `POST /reports` ทุกบัญชี รายงานซ้ำรายการเดิมไม่ได้ ส่วน `GET /reports` เฉพาะทีมงาน รวมตามโพสต์หรือความคิดเห็น
- `POST /reports/{designs,comments,clips}/:id/dismiss` ต้องส่ง `before` (เวลารายงานล่าสุดที่เห็น) รายงานที่มาทีหลังยังรอตรวจ
- `POST /reports/designs/:id/hide` ใช้ได้เฉพาะสถานะใน `HIDEABLE_STATUSES` เปลี่ยน `moderation` เป็น REJECTED และเก็บ `hiddenReason` ซึ่งล้างเมื่อเจ้าของแก้โพสต์
- `POST /reports/comments/:id/hide` ตั้ง `deletedAt` ผลและผู้ตรวจเก็บใน `Report`

## วิดีโอสั้น
- `Clip` แยกจาก `Design` ผูกกันด้วย `Clip.designId` ไลค์อยู่ใน `ClipLike` ส่วน `Comment` `Share` และ `Report` ใช้ตารางเดียวกับผลงาน โดยผูกได้อย่างใดอย่างหนึ่ง (มี CHECK ในฐานข้อมูล)
- `GET /clips?following=1&designId=&designerId=&page=` หน้าละ 6 คลิป ฟีดแนะนำเรียงตามไลค์ใน 7 วัน ผลงานที่ยังไม่ผ่านการตรวจหรือถูกซ่อนไม่ส่งมากับวิดีโอ
- `POST /clips` ส่งไฟล์กับคำบรรยายพร้อมกัน API ตรวจชนิด การเข้ารหัส และความยาวจากเนื้อไฟล์ (`clips/video.ts`) รับ MP4 ที่เป็น H.264, AV1 หรือ VP9 ไม่รับ HEVC และ MOV เพราะบางเครื่องเปิดไม่ได้ ยังไม่มีการแปลงไฟล์
- เบราว์เซอร์อัปโหลดผ่าน `/videos/upload` ของเว็บ ซึ่งส่งต่อให้ API โดยไม่เก็บทั้งไฟล์ในหน่วยความจำ ถ้า deploy บน Cloudflare ต้องตรวจขีดจำกัดขนาดคำขอก่อน หรือเปลี่ยนเป็นอัปโหลดตรงเข้า R2
- `GET /files/videos/:key` รองรับการขอทีละช่วง ลิงก์ไฟล์เป็นสาธารณะแบบเดียวกับภาพ คลิปที่ลบหรือถูกซ่อนหายจากทุกหน้าแต่ไฟล์ยังเก็บไว้
- ขีดจำกัดอยู่ที่ `MAX_CLIP_*` ใน `packages/shared`

## ไฟล์สำหรับผลิต
- `ProductionFile` เก็บใน `UPLOAD_DIR/production` แยกจาก `PrivateFile` ซึ่งเปิดสาธารณะเมื่อโพสต์ผ่านการตรวจ ห้ามรวมกัน
- `GET /production/:designId` เจ้าของได้ไฟล์ ร้านที่เปิดให้ และประวัติ ร้านที่มีสิทธิ์ได้เฉพาะไฟล์ คนอื่นได้ 404
- สิทธิ์ของร้านคำนวณใหม่ทุกครั้งใน `openTo`: ขั้น PLANNING ดู `Quote.filesSharedAt` (`PUT`/`DELETE /production/quotes/:id`) หลังเปิดจองดูร้านของแคมเปญเท่านั้น จนถึงสถานะ SHIPPING
- `POST /production/:designId/accept` เก็บสำเนาข้อความใน `ProductionAgreement` แก้ `PRODUCTION_TERMS` แล้วร้านที่ยอมรับไปก่อนไม่ต้องยอมรับใหม่
- `GET /production/files/:id` จดลง `ProductionDownload` ก่อนส่งไฟล์ให้ร้าน ลบไฟล์แล้วแถวยังอยู่เพื่อเก็บประวัติ
- ตรวจนามสกุลกับเนื้อไฟล์เบื้องต้นเท่านั้น ยังไม่ได้ตรวจว่าแบบพิมพ์ได้จริงหรือสแกนไวรัส

## สมัครเปิดร้าน
- `GET`/`PUT /shops/application` เฉพาะผู้ซื้อ เก็บในตาราง `Shop` ที่ `verified = false` ส่งใหม่แล้ว `revision` เพิ่มและล้าง `rejection`
- `GET /shops/applications` และ `POST /shops/:id/moderate` เฉพาะทีมงาน ต้องส่ง `revision` ที่เห็นตอนตรวจ อนุมัติแล้วเปลี่ยน role เป็น SHOP ใน transaction เดียวกัน
- มีใบสมัครรอตรวจอยู่จะเปลี่ยนเป็นดีไซเนอร์ไม่ได้

## หน้าร้านผลิต
- `GET /shops/:id` เปิดเฉพาะร้านที่ยืนยันแล้ว และส่งข้อมูลเหมือนกันทุกบทบาท
- เมนูโปรไฟล์ของร้านใช้หน้าเว็บ `/shops/mine` ซึ่งพาไปหน้าร้านของตัวเอง
- ร้านแก้ผ่าน `PUT /shops/mine` ได้เฉพาะช่องใน `shopProfileInput`
- ลิงก์ติดต่อรับเฉพาะโดเมนของแต่ละช่องทาง และเว็บไซต์รับเฉพาะ http/https

## ฟีด
- `GET /designs?status=A,B` รับหลายสถานะ `sort=closing` เรียงงานที่ใกล้ปิดจองก่อน ปุ่มสถานะต่อ role อยู่ใน `features/designs/feed-filters.tsx`

- `PUT /designs/:id/open-date` เฉพาะเจ้าของ ก่อนเปิดจอง ไม่ต้องตรวจโพสต์ใหม่ เก็บใน `Design.expectedOpenAt` และส่งเป็น `opensAt` เฉพาะที่ยังไม่เลยกำหนด

## ถ้วยรางวัลและร้านที่ร่วมงาน
- เกณฑ์ถ้วยอยู่ที่ `TROPHY_GOALS` ใน `packages/shared` คำนวณสดตอนเปิด `GET /designers/:id` ไม่เก็บถ้วยที่ได้ลงฐานข้อมูล
- ไลค์นับเฉพาะโพสต์ที่อนุมัติ จองครบเป้านับหลังปิดจองแล้วเท่านั้น
- `PUT`/`DELETE /designers/:id/trophies/:trophy/revocation` เฉพาะทีมงาน เหตุผลส่งให้เฉพาะเจ้าของและทีมงาน
- `GET /shops/mine/partners` และ `PUT`/`DELETE /shops/mine/partners/:designerId` เฉพาะร้านที่ส่งมอบงานให้ดีไซเนอร์คนนั้นสำเร็จแล้ว
- `GET /designers/:id/partners/:shopId` แกลเลอรี่งานที่ส่งมอบแล้วของคู่นั้น ตอบ 404 ถ้าร้านยังไม่ยืนยัน
- `PartnershipEvent` เพิ่มแถวใหม่ทุกครั้งที่สถานะเปลี่ยน แถวล่าสุดคือสถานะปัจจุบัน

## ประเภทร้านและหมวด
- `canMake(types, category)` ใน `packages/shared` ตัดสินว่าร้านกดสนใจผลิตและเสนอราคาหมวดนั้นได้ไหม `viewerShop.makes` ส่งผลนี้ให้หน้าเว็บ

## ไซซ์เสื้อผ้า
- `Design.sizes` เลือกจาก `SIZES` ใน `packages/shared` หมวดเสื้อผ้าต้องมีอย่างน้อยหนึ่งไซซ์ หมวดอื่นเก็บเป็นค่าว่างเสมอ โพสต์ที่ไม่มีไซซ์ร้านเสนอราคาไม่ได้และเปิดจองไม่ได้
- `POST /orders` ต้องส่ง `size` ที่อยู่ใน `Design.sizes` เมื่อเป็นเสื้อผ้า เก็บใน `Order.size`
- `GET /campaigns/mine` และ `/campaigns/:id/shipments` ส่ง `options` เป็นยอดที่ชำระแล้วแยกตามรูปแบบและไซซ์

## รูปแบบสินค้า
- ตาราง `DesignVariant` เก็บชื่อ ลำดับ และภาพปก จำนวนจำกัดด้วย `MIN_VARIANTS`, `MAX_VARIANTS` ใน `packages/shared` ภาพปกอัปโหลดทาง `POST /files/images` เหมือนภาพโพสต์ แต่ไม่นับใน `MAX_IMAGES`
- `POST /designs` และ `PUT /designs/:id` รับ `variants: [{ name, image? }]` ตอนแก้ไขไม่ส่งมาคือใช้ของเดิม ค่าว่างคือมีแบบเดียว แก้แล้วต้องตรวจโพสต์ใหม่
- `POST /orders` ต้องส่ง `variant` เป็นชื่อที่เปิดขายเมื่อผลงานมีรูปแบบ เก็บใน `Order.variant` เป็นชื่อได้ เพราะแก้รูปแบบไม่ได้หลังมีใบเสนอราคา

## ของพรีเมียม (พักไว้)
- ปิดอยู่จนกว่าจะตั้ง `ENABLE_PREMIUM=true` ทั้ง web และ api ตอนปิด API ไม่โหลดโมดูล `premium` และหน้าเว็บตอบ 404 ตารางและข้อมูลยังอยู่ ประเภทร้านที่ซ่อนไว้ไม่หายเมื่อทีมงานแก้ประเภทอื่น
- โมดูล `premium` แยกจาก `Design` และ `Order` ไม่มีการรับเงิน `PremiumRequest` ไม่ใช่คำสั่งซื้อและไม่นับเป็นยอดจอง
- `/premium/posts` ผลงานของร้าน แก้แล้วกลับเป็น PENDING ทีมงานส่ง `revision` ที่เห็น และซ่อนโพสต์ที่อนุมัติแล้วได้พร้อมเหตุผล
- `PUT /premium/template` แบบฟอร์มของร้าน ชนิดช่องอยู่ใน `FIELD_TYPES` และกฎอยู่ใน `premiumTemplateInput` ของ `packages/shared` คำขอต้องส่ง `templateRevision` ที่ลูกค้าเห็น
- คำขอเก็บสำเนาคำถามและคำตอบ เปิดได้เฉพาะลูกค้ากับร้านนั้น ทีมงานเปิดไม่ได้ ค้างรอตอบได้ 3 รายการต่อร้านต่อคน
- ไฟล์แนบ (`PrivateFile`) เก็บใน `UPLOAD_DIR/private` อัปโหลดที่ `POST /attachments` เปิดผ่าน `GET /attachments/:id` ซึ่งตรวจสิทธิ์ทุกครั้งและบังคับดาวน์โหลด ห้ามย้ายไปเส้นทาง `/files/images` ไฟล์คำขอเปิดได้เฉพาะลูกค้ากับร้านนั้น ไฟล์โพสต์เปิดได้ทุกคนเมื่อโพสต์ผ่านการตรวจ ก่อนนั้นเฉพาะเจ้าของกับทีมงาน รับเฉพาะ PDF และภาพ ไฟล์ที่ไม่ได้ส่งลบเมื่อเจ้าของอัปโหลดครั้งถัดไปหลัง 1 วัน
- `ShopContactClick` นับจำนวนการกดติดต่อ ไม่เก็บตัวผู้กด
- `Shop.types` มีได้หลายค่าจาก `SHOP_TYPES` ใช้ `canMake` และ `doesPremium` ตรวจสิทธิ์ทั้งใน API และหน้าเว็บ ทีมงานแก้ที่ `PUT /shops/:id/types` ถอนประเภทที่มีงานค้างไม่ได้
- โพสต์มี `links` และ `files` ใน `createDesignInput` และ `premiumPostInput` ถ้าไม่ส่งตอนแก้ไขคือใช้ของเดิม

## โครงสร้างโค้ด
- `apps/web` (Next.js): `app/` route, `features/<domain>/`, `components/ui/`, `styles/tokens.css`
- `apps/api` (NestJS): หนึ่งโมดูลต่อหนึ่งโดเมน แยก controller กับ service ใช้ Prisma ตรงใน service และตรวจข้อมูลเข้าด้วย zod จาก `packages/shared`
- `packages/shared`: type และค่าคงที่ที่ใช้ร่วมกัน เช่น สถานะแคมเปญ
- แนวทางของ mockup ปัจจุบันอยู่ใน `README.md`

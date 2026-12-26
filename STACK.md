# Tech stack สำหรับ MVP
| ส่วน | ใช้ |
|---|---|
| Frontend | Next.js + TypeScript + Tailwind บน Cloudflare Workers (OpenNext) |
| Backend | NestJS (REST) บน Railway / Render / Fly.io |
| Database | PostgreSQL (Supabase) + Prisma |
| Auth | Supabase Auth ให้ NestJS ตรวจ JWT และ Role |
| ไฟล์ STL และรูป | Cloudflare R2 แยก bucket สาธารณะกับ private |
| ชำระเงิน | MockPaymentProvider |

## Cloudflare
- DNS, CDN, SSL, WAF และ rate limiting หน้าเว็บกับ API
- R2: NestJS ตรวจสิทธิ์และ NDA ก่อนออก signed URL อายุสั้น และบันทึก log
- Turnstile: สมัครสมาชิก login รายงาน และฟอร์มติดต่อ

## โมดูล NestJS
auth, users, designs, shops, quotes, campaigns, orders, payments, reviews, files

## ชำระเงินจำลอง
- interface `PaymentProvider`: createPayment, refund, handleWebhook
- MVP ใช้ MockPaymentProvider (สำเร็จ / ไม่สำเร็จ) เปลี่ยนเป็น Opn หรือ Stripe ภายหลัง
- ห้ามเปิดรับเงินจริงขณะใช้ mock และต้องปิดปุ่มจำลองบน production

## คะแนนร้าน
- รีวิวได้เฉพาะคำสั่งผลิตที่ส่งมอบแล้ว หนึ่งรีวิวต่อหนึ่งงาน
- อันดับคะแนน = (เฉลี่ย × จำนวนรีวิว + 4.5 × 10) / (จำนวนรีวิว + 10)
- ยอดนิยม = จำนวนงานสำเร็จ

## โครงสร้างโค้ดเมื่อพัฒนาจริง
- `apps/web` (Next.js): `app/` route, `features/<domain>/`, `components/ui/`, `styles/tokens.css`
- `apps/api` (NestJS): หนึ่งโมดูลต่อหนึ่งโดเมน แยก controller, service, repository, dto
- `packages/shared`: type และค่าคงที่ที่ใช้ร่วมกัน เช่น สถานะแคมเปญ
- แนวทางของ mockup ปัจจุบันอยู่ใน `README.md`

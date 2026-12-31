import { forwardStripeWebhook } from '@/lib/payments';

/** ทางเข้าเดียวจากภายนอก เพราะ API ไม่เปิด port ออกอินเทอร์เน็ต */
export const POST = forwardStripeWebhook;

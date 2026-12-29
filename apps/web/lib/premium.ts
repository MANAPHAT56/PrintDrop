import 'server-only';

/** ระบบของพรีเมียมพักไว้ ต้องตั้งค่าเดียวกันทั้ง web และ api */
export const premiumOn = process.env.ENABLE_PREMIUM === 'true';

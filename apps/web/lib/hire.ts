import 'server-only';

/** แถบจ้างผลิต ปิดไว้จนกว่าจะมีร้านพอ ต้องตั้งค่าเดียวกันทั้ง web และ api */
export const hireOn = process.env.ENABLE_HIRE === 'true';

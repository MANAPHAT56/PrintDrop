'use client';
export default function ErrorPage({ reset }: { reset: () => void }) { return <div className="panel mt-6"><h1 className="mb-2">เปิดหน้านี้ไม่สำเร็จ</h1><p className="mb-4">ระบบอาจขัดข้องชั่วคราว</p><button className="btn" onClick={reset}>ลองใหม่</button></div>; }

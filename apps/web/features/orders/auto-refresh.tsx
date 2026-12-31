'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** ผลจ่ายเงินมาทาง webhook ช้ากว่าผู้ซื้อกลับถึงหน้านี้ได้เล็กน้อย จึงดูซ้ำให้ราวหนึ่งนาที */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    let left = 15;
    const timer = setInterval(() => { if (left-- > 0) router.refresh(); else clearInterval(timer); }, 4000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}

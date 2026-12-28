import type { NextConfig } from 'next';

const api = process.env.API_URL ?? 'http://127.0.0.1:4000';
const config: NextConfig = {
  poweredByHeader: false,
  // docker/Dockerfile.prod ใช้ชุดไฟล์ขนาดเล็กที่รันได้เอง
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  // รูปมาจาก API แต่เปิดผ่านโดเมนเว็บ เพื่อให้สร้างภาพสตอรี่จาก canvas ได้
  async rewrites() { return [{ source: '/files/:path*', destination: `${api}/files/:path*` }]; },
  async headers() { return [{ source: '/:path*', headers: [{ key: 'X-Frame-Options', value: 'DENY' }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }] }]; },
};
export default config;

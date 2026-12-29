import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { premiumOn } from '@/lib/premium';

export default function PremiumLayout({ children }: { children: ReactNode }) {
  if (!premiumOn) notFound();
  return children;
}

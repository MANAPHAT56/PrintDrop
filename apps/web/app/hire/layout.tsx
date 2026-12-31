import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { hireOn } from '@/lib/hire';

export default function HireLayout({ children }: { children: ReactNode }) {
  if (!hireOn) notFound();
  return children;
}

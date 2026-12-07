'use client';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { MIGRATED, hrefOf } from '@/lib/nav';

/** Navigate to a menu route: a migrated route stays in Next.js, every other route opens the prototype (/#/route). */
export function useGo() {
  const router = useRouter();
  return useCallback((r: string) => {
    if (MIGRATED.has(r)) router.push(hrefOf(r));
    else window.location.href = hrefOf(r);
  }, [router]);
}

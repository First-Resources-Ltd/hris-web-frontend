import type { ReactNode } from 'react';
import { AppShell } from '@/components/shell/AppShell';

/* Every migrated screen (one folder per route) shares the sidebar + top bar. */
export default function HrisLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

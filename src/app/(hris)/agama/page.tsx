'use client';
/* System Manager › General Master File › Religion (prototype CFG['/agama'], api-10-system-org.js master('/agama')) */
import { MasterListScreen } from '@/components/list/MasterListScreen';
import { SPECS } from '@/screens/registry';

export default function Page() {
  return <MasterListScreen route="/agama" spec={SPECS['/agama']} />;
}

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SchoolAdminRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/school-admin/dashboard');
  }, [router]);

  return null;
}

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function FeesManagementRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/fees-management/dashboard');
  }, [router]);

  return null;
}

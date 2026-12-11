'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function NoticeManagementRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/notice-management/dashboard');
  }, [router]);

  return null;
}

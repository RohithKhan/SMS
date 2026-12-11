'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ExaminationIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/examination/dashboard');
  }, [router]);

  return null;
}

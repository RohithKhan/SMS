'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';

export function useAiAccess(tokenStorageKey: string) {
  const [aiEnabled, setAiEnabled] = useState(false);
  const [plan, setPlan] = useState<'base' | 'pro' | 'premium'>('base');
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const token = localStorage.getItem(tokenStorageKey);
        if (!token) {
          if (active) setIsChecking(false);
          return;
        }
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/mcp/ai-access`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!active) return;
        setAiEnabled(Boolean(res.data?.aiEnabled));
        if (res.data?.plan === 'pro' || res.data?.plan === 'premium' || res.data?.plan === 'base') {
          setPlan(res.data.plan);
        }
      } catch {
        if (active) setAiEnabled(false);
      } finally {
        if (active) setIsChecking(false);
      }
    };
    check();
    return () => {
      active = false;
    };
  }, [tokenStorageKey]);

  return { aiEnabled, plan, isChecking };
}

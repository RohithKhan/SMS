'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, GraduationCap, Receipt, Wallet } from 'lucide-react';
import { LoginCard } from '@/components/auth/login-card';
import { BlueprintGrid, GradientBlob } from '@/components/site/backgrounds';
import { ThemeSwitcher } from '@/components/site/theme-switcher';

export default function FeesManagementLoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_URL}/fees/login`, {
        email,
        password,
      });

      if (res.data?.token) {
        localStorage.setItem('feesToken', res.data.token);
        router.push('/fees-management/dashboard');
      } else {
        setError('Login failed. Please check your credentials.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'An error occurred during login.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="grid min-h-screen lg:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-surface-2 lg:flex">
          <BlueprintGrid className="opacity-20" />
          <GradientBlob className="-top-24 -left-16 h-[32rem] w-[32rem]" color="bg-emerald-500/20" />
          <GradientBlob className="bottom-0 right-0 h-[26rem] w-[26rem]" color="bg-lime-400/15" delay={4} />

          <div className="relative z-10 flex h-full flex-col justify-between p-12">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-lime-400 text-white shadow-md">
                <GraduationCap className="h-5 w-5" />
              </span>
              <span className="font-display text-lg font-semibold tracking-tight">Scholara</span>
            </Link>

            <div className="relative mx-auto flex aspect-square w-full max-w-md items-center justify-center">
              <motion.svg
                viewBox="0 0 480 480"
                fill="none"
                className="h-full w-full animate-float-slow"
                aria-hidden
              >
                <g stroke="hsl(152 69% 42%)" strokeWidth="1.2" opacity="0.55" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="100" y="110" width="280" height="260" rx="10" />
                  <line x1="100" y1="160" x2="380" y2="160" />
                  <rect x="130" y="190" width="90" height="50" rx="6" opacity="0.5" />
                  <rect x="260" y="190" width="90" height="50" rx="6" opacity="0.5" />
                  <line x1="130" y1="276" x2="350" y2="276" opacity="0.4" />
                  <rect x="130" y="294" width="220" height="12" rx="6" opacity="0.3" />
                  <rect x="130" y="294" width="175" height="12" rx="6" opacity="0.7" />
                  <line x1="130" y1="330" x2="290" y2="330" opacity="0.4" />
                </g>
              </motion.svg>
            </div>

            <div className="max-w-md">
              <div className="flex gap-5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><Wallet className="h-4 w-4 text-emerald-500" /> Class &amp; Individual</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-lime-500" /> Paid &amp; Balance</span>
                <span className="flex items-center gap-1.5"><Receipt className="h-4 w-4 text-teal-400" /> PDF Receipts</span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative flex items-center justify-center overflow-hidden px-4 py-12 sm:px-8">
          <GradientBlob className="-top-20 right-0 h-72 w-72" color="bg-emerald-500/15" />
          <GradientBlob className="bottom-0 -left-16 h-64 w-64" color="bg-lime-400/10" delay={4} />

          <div className="relative w-full max-w-md">
            <div className="mb-6 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
                <ArrowLeft className="h-4 w-4" /> Back home
              </Link>
              <ThemeSwitcher />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-lime-400 text-white shadow-md">
                <Wallet className="h-6 w-6" />
              </span>
              <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                Fees Management Portal
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Allocate class or student fees, record full or partial payments, track balances, and issue official PDF receipts.
              </p>
            </motion.div>

            <div className="mt-8">
              {error && (
                <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}
              <LoginCard
                portalName="Fees Management"
                forgotPasswordHref="/forgot-password/fees-management"
                dashboardHref="/fees-management/dashboard"
                accentClass="from-emerald-500 to-lime-400"
                onSubmit={handleLogin}
                isLoading={isLoading}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

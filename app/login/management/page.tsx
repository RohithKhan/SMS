'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Briefcase, BarChart3, TrendingUp, PieChart } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { LoginCard } from '@/components/auth/login-card';
import { motion } from 'framer-motion';

function ManagementIllustration() {
  return (
    <motion.svg
      viewBox="0 0 480 480"
      fill="none"
      className="h-full w-full animate-float-slow"
      aria-hidden
    >
      <g stroke="currentColor" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500">
        {/* Abstract Dashboard Layout */}
        <rect x="100" y="140" width="160" height="120" rx="6" />
        <rect x="280" y="140" width="100" height="120" rx="6" />
        <rect x="100" y="280" width="280" height="100" rx="6" />

        {/* Line Chart in bottom panel */}
        <path d="M120 360 L160 320 L200 340 L260 295 L320 310 L360 290" />
        <circle cx="160" cy="320" r="3" fill="currentColor" />
        <circle cx="200" cy="340" r="3" fill="currentColor" />
        <circle cx="260" cy="295" r="3" fill="currentColor" />
        <circle cx="320" cy="310" r="3" fill="currentColor" />
        <circle cx="360" cy="290" r="3" fill="currentColor" />

        {/* Bar Chart in top left panel */}
        <rect x="120" y="220" width="20" height="20" rx="2" fill="currentColor" fillOpacity="0.2" />
        <rect x="155" y="190" width="20" height="50" rx="2" fill="currentColor" fillOpacity="0.4" />
        <rect x="190" y="170" width="20" height="70" rx="2" fill="currentColor" fillOpacity="0.6" />
        <rect x="225" y="200" width="20" height="40" rx="2" fill="currentColor" fillOpacity="0.2" />
        <line x1="110" y1="240" x2="250" y2="240" opacity="0.3" />

        {/* Pie Chart in top right panel */}
        <circle cx="330" cy="200" r="40" opacity="0.3" />
        <path d="M330 200 L330 160 A40 40 0 0 1 370 200 Z" fill="currentColor" fillOpacity="0.5" />
        <path d="M330 200 L370 200 A40 40 0 0 1 300 225 Z" fill="currentColor" fillOpacity="0.2" />

        {/* UI Elements / Skeleton Text */}
        <line x1="120" y1="160" x2="180" y2="160" opacity="0.4" />
        <line x1="120" y1="172" x2="150" y2="172" opacity="0.2" />

        <line x1="300" y1="160" x2="340" y2="160" opacity="0.4" />

        <line x1="120" y1="300" x2="160" y2="300" opacity="0.4" />
        <line x1="120" y1="312" x2="140" y2="312" opacity="0.2" />
      </g>
    </motion.svg>
  );
}

export default function ManagementLogin() {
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
      const res = await axios.post(`${process.env.NEXT_PUBLIC_URL}/management/login`, {
        email,
        password,
      });

      if (res.data?.token) {
        localStorage.setItem('managementToken', res.data.token);
        router.push('/management/dashboard');
      } else {
        setError('Login failed. Please check your credentials.');
      }
    } catch (err: any) {
      console.error('Management login error', err);
      setError(err.response?.data?.message || 'An error occurred during login.');
    } finally {
      setIsLoading(false);
    }
  };

  const stats = [
    { label: 'Revenue', value: '+14%', icon: TrendingUp, colorClass: 'text-amber-500' },
    { label: 'Growth', value: '+2.4k', icon: BarChart3, colorClass: 'text-orange-500' },
    { label: 'Margin', value: '28%', icon: PieChart, colorClass: 'text-amber-400' },
  ];

  return (
    <AuthLayout
      portalName="Board Management"
      description="Executive dashboards, financial summaries, and institution-wide strategic performance reporting at a glance."
      icon={Briefcase}
      accentClass="from-amber-500 to-orange-400"
      blobColors={['bg-amber-500/20', 'bg-orange-400/15']}
      illustration={<ManagementIllustration />}
      stats={stats}
    >
      {error && (
        <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
          {error}
        </div>
      )}
      <LoginCard
        portalName="Management"
        forgotPasswordHref="/forgot-password/management"
        dashboardHref="/management/dashboard"
        accentClass="from-amber-500 to-orange-400"
        onSubmit={handleLogin}
        isLoading={isLoading}
      />
    </AuthLayout>
  );
}

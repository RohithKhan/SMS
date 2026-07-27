'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, LineChart, Bell, Calendar } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { LoginCard } from '@/components/auth/login-card';
import { motion } from 'framer-motion';

function ParentIllustration() {
  return (
    <motion.svg
      viewBox="0 0 480 480"
      fill="none"
      className="h-full w-full animate-float-slow"
      aria-hidden
    >
      <g stroke="currentColor" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" strokeLinejoin="round" className="text-orange-500">
        {/* Mobile Device / App Frame */}
        <rect x="150" y="80" width="180" height="320" rx="24" />
        <line x1="220" y1="100" x2="260" y2="100" strokeWidth="3" opacity="0.3" />
        
        {/* Student Profile Header */}
        <circle cx="240" cy="150" r="24" className="text-amber-400" />
        <line x1="200" y1="190" x2="280" y2="190" strokeWidth="2" opacity="0.5" />
        <line x1="220" y1="204" x2="260" y2="204" opacity="0.3" />
        
        {/* App Content Cards */}
        <rect x="170" y="230" width="140" height="40" rx="8" fill="currentColor" fillOpacity="0.05" />
        <circle cx="190" cy="250" r="8" opacity="0.4" />
        <line x1="210" y1="246" x2="290" y2="246" opacity="0.5" />
        <line x1="210" y1="254" x2="260" y2="254" opacity="0.3" />

        <rect x="170" y="280" width="140" height="40" rx="8" fill="currentColor" fillOpacity="0.05" />
        <circle cx="190" cy="300" r="8" opacity="0.4" />
        <line x1="210" y1="296" x2="280" y2="296" opacity="0.5" />
        <line x1="210" y1="304" x2="250" y2="304" opacity="0.3" />

        <rect x="170" y="330" width="140" height="40" rx="8" fill="currentColor" fillOpacity="0.05" />
        <circle cx="190" cy="350" r="8" opacity="0.4" />
        <line x1="210" y1="346" x2="270" y2="346" opacity="0.5" />
        <line x1="210" y1="354" x2="240" y2="354" opacity="0.3" />

        {/* Floating Notification Badges */}
        <circle cx="330" cy="140" r="12" className="text-amber-500" fill="currentColor" />
        <text x="330" y="144" fontSize="12" fill="white" textAnchor="middle" stroke="none">2</text>

        <path d="M120 250 L140 240 L140 260 Z" fill="currentColor" opacity="0.4" />
        <circle cx="110" cy="250" r="16" opacity="0.2" />
      </g>
    </motion.svg>
  );
}

export default function ParentLogin() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      router.push('/parent/dashboard');
    }, 1500);
  };

  const stats = [
    { label: 'Progress', value: 'Live', icon: LineChart, colorClass: 'text-orange-500' },
    { label: 'Alerts', value: 'Instant', icon: Bell, colorClass: 'text-amber-500' },
    { label: 'Events', value: 'Synced', icon: Calendar, colorClass: 'text-orange-400' },
  ];

  return (
    <AuthLayout
      portalName="Parent Portal"
      description="Track your child's attendance, grades, fees, and school notices in real-time, right from your phone or desktop."
      icon={Users}
      accentClass="from-orange-500 to-amber-400"
      blobColors={['bg-orange-500/20', 'bg-amber-400/15']}
      illustration={<ParentIllustration />}
      stats={stats}
    >
      <LoginCard
        portalName="Parents"
        forgotPasswordHref="/forgot-password/parent"
        dashboardHref="/parent/dashboard"
        accentClass="from-orange-500 to-amber-400"
        onSubmit={handleLogin}
        isLoading={isLoading}
      />
    </AuthLayout>
  );
}

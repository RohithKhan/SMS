'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GraduationCap, Users, BookOpen, Clock } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { LoginCard } from '@/components/auth/login-card';
import { motion } from 'framer-motion';

function StaffIllustration() {
  return (
    <motion.svg
      viewBox="0 0 480 480"
      fill="none"
      className="h-full w-full animate-float-slow"
      aria-hidden
    >
      <g stroke="currentColor" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" strokeLinejoin="round" className="text-teal-500">
        {/* Interactive Whiteboard / Screen */}
        <rect x="100" y="100" width="280" height="180" rx="8" />
        <rect x="120" y="280" width="240" height="20" rx="4" opacity="0.4" />
        <line x1="220" y1="300" x2="200" y2="340" />
        <line x1="260" y1="300" x2="280" y2="340" />
        
        {/* Screen Content */}
        <line x1="140" y1="140" x2="340" y2="140" strokeWidth="2" opacity="0.3" />
        <rect x="140" y="170" width="100" height="70" rx="4" fill="currentColor" fillOpacity="0.1" />
        <rect x="260" y="170" width="80" height="30" rx="4" opacity="0.5" />
        <rect x="260" y="210" width="80" height="30" rx="4" opacity="0.5" />
        
        {/* Digital Stylus / Pen */}
        <path d="M360 220 L380 200 L400 220 L380 240 Z" fill="currentColor" className="text-cyan-400" opacity="0.8" />
        <path d="M380 240 L370 270 L360 220" opacity="0.5" />
        <line x1="390" y1="210" x2="370" y2="230" />

        {/* Abstract Student Nodes */}
        <circle cx="160" cy="360" r="14" opacity="0.3" />
        <line x1="150" y1="380" x2="170" y2="380" opacity="0.3" />
        <circle cx="240" cy="370" r="14" opacity="0.5" />
        <line x1="230" y1="390" x2="250" y2="390" opacity="0.5" />
        <circle cx="320" cy="360" r="14" opacity="0.3" />
        <line x1="310" y1="380" x2="330" y2="380" opacity="0.3" />
      </g>
    </motion.svg>
  );
}

export default function StaffLogin() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      router.push('/staff/dashboard');
    }, 1500);
  };

  const stats = [
    { label: 'Students', value: '142', icon: Users, colorClass: 'text-teal-500' },
    { label: 'Classes', value: '6', icon: BookOpen, colorClass: 'text-cyan-400' },
    { label: 'Schedule', value: '24h', icon: Clock, colorClass: 'text-teal-400' },
  ];

  return (
    <AuthLayout
      portalName="Staff Portal"
      description="Mark attendance, record grades, share resources, and communicate directly with your classes."
      icon={GraduationCap}
      accentClass="from-teal-500 to-cyan-400"
      blobColors={['bg-teal-500/20', 'bg-cyan-400/15']}
      illustration={<StaffIllustration />}
      stats={stats}
    >
      <LoginCard
        portalName="Staff"
        forgotPasswordHref="/forgot-password/staff"
        dashboardHref="/staff/dashboard"
        accentClass="from-teal-500 to-cyan-400"
        onSubmit={handleLogin}
        isLoading={isLoading}
      />
    </AuthLayout>
  );
}

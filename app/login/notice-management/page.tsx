'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Megaphone, BellRing, MailOpen, Radio } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { LoginCard } from '@/components/auth/login-card';
import { motion } from 'framer-motion';

function NoticeManagementIllustration() {
  return (
    <motion.svg
      viewBox="0 0 480 480"
      fill="none"
      className="h-full w-full animate-float-slow"
      aria-hidden
    >
      <g stroke="currentColor" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" strokeLinejoin="round" className="text-violet-500">
        {/* Megaphone/Broadcast Icon */}
        <path d="M160 200 L260 160 L260 320 L160 280 Z" className="text-fuchsia-400" />
        <path d="M160 200 L120 200 A20 20 0 0 0 100 220 L100 260 A20 20 0 0 0 120 280 L160 280" />
        <path d="M120 280 L140 340 L160 340" />
        
        {/* Broadcast Waves */}
        <path d="M290 200 A60 60 0 0 1 290 280" strokeWidth="2" opacity="0.3" />
        <path d="M310 180 A90 90 0 0 1 310 300" strokeWidth="2" opacity="0.5" />
        <path d="M330 160 A120 120 0 0 1 330 320" strokeWidth="2" opacity="0.7" />
        
        {/* Digital Particles */}
        <circle cx="380" cy="140" r="3" fill="currentColor" />
        <circle cx="420" cy="220" r="2" fill="currentColor" />
        <circle cx="390" cy="360" r="4" fill="currentColor" opacity="0.5" />
        <circle cx="280" cy="120" r="2" fill="currentColor" opacity="0.4" />

        {/* Audience Nodes */}
        <rect x="360" y="200" width="40" height="24" rx="4" opacity="0.3" />
        <line x1="370" y1="212" x2="390" y2="212" opacity="0.5" />
        
        <rect x="370" y="240" width="40" height="24" rx="4" opacity="0.3" />
        <line x1="380" y1="252" x2="400" y2="252" opacity="0.5" />
        
        <rect x="350" y="280" width="40" height="24" rx="4" opacity="0.3" />
        <line x1="360" y1="292" x2="380" y2="292" opacity="0.5" />
      </g>
    </motion.svg>
  );
}

export default function NoticeManagementLogin() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      router.push('/notice-management/dashboard');
    }, 1500);
  };

  const stats = [
    { label: 'Notices', value: '1.2M', icon: Megaphone, colorClass: 'text-violet-500' },
    { label: 'Read Rate', value: '88%', icon: MailOpen, colorClass: 'text-fuchsia-400' },
    { label: 'Reach', value: '450k', icon: Radio, colorClass: 'text-violet-400' },
  ];

  return (
    <AuthLayout
      portalName="Notice Management"
      description="Publish circulars to specific audiences and maintain an immutable notice archive across the institution."
      icon={Megaphone}
      accentClass="from-violet-500 to-fuchsia-400"
      blobColors={['bg-violet-500/20', 'bg-fuchsia-400/15']}
      illustration={<NoticeManagementIllustration />}
      stats={stats}
    >
      <LoginCard
        portalName="Notices"
        forgotPasswordHref="/forgot-password/notice-management"
        dashboardHref="/notice-management/dashboard"
        accentClass="from-violet-500 to-fuchsia-400"
        onSubmit={handleLogin}
        isLoading={isLoading}
      />
    </AuthLayout>
  );
}

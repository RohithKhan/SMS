'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarCheck, Fingerprint, Clock, UserCheck } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { LoginCard } from '@/components/auth/login-card';
import { motion } from 'framer-motion';

function AttendanceIllustration() {
  return (
    <motion.svg
      viewBox="0 0 480 480"
      fill="none"
      className="h-full w-full animate-float-slow"
      aria-hidden
    >
      <g stroke="currentColor" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" strokeLinejoin="round" className="text-sky-500">
        {/* Calendar / Matrix Grid */}
        <rect x="120" y="120" width="240" height="240" rx="8" />
        <line x1="120" y1="180" x2="360" y2="180" opacity="0.4" />
        
        {/* Columns */}
        {[1, 2, 3].map((i) => (
          <line key={i} x1={120 + i * 60} y1="180" x2={120 + i * 60} y2="360" opacity="0.3" />
        ))}
        {/* Rows */}
        {[1, 2].map((i) => (
          <line key={i} x1="120" y1={180 + i * 60} x2="360" y2={180 + i * 60} opacity="0.3" />
        ))}

        {/* Matrix Checks */}
        {/* Row 1 */}
        <path d="M140 210 L145 215 L155 205" strokeWidth="2" className="text-indigo-400" />
        <path d="M200 210 L205 215 L215 205" strokeWidth="2" className="text-indigo-400" />
        <path d="M260 210 L265 215 L275 205" strokeWidth="2" className="text-indigo-400" />
        <path d="M320 205 L335 215 M335 205 L320 215" strokeWidth="2" opacity="0.5" /> {/* Absent Cross */}
        
        {/* Row 2 */}
        <path d="M140 270 L145 275 L155 265" strokeWidth="2" className="text-indigo-400" />
        <path d="M200 270 L205 275 L215 265" strokeWidth="2" className="text-indigo-400" />
        
        {/* Header Elements */}
        <circle cx="150" cy="150" r="10" opacity="0.5" />
        <line x1="170" y1="146" x2="220" y2="146" opacity="0.5" />
        <line x1="170" y1="154" x2="200" y2="154" opacity="0.3" />

        <circle cx="280" cy="150" r="10" opacity="0.5" />
        <line x1="300" y1="146" x2="330" y2="146" opacity="0.5" />
        <line x1="300" y1="154" x2="320" y2="154" opacity="0.3" />
        
        {/* Floating Identity/Fingerprint Element */}
        <rect x="310" y="310" width="80" height="80" rx="12" fill="currentColor" fillOpacity="0.05" className="text-indigo-400" />
        <path d="M340 340 Q350 330 360 340 M335 350 Q350 335 365 350 M330 360 Q350 340 370 360 M335 370 Q350 355 365 370" opacity="0.6" />
      </g>
    </motion.svg>
  );
}

export default function AttendanceLogin() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      router.push('/attendance/dashboard');
    }, 1500);
  };

  const stats = [
    { label: 'Present', value: '96.2%', icon: UserCheck, colorClass: 'text-sky-500' },
    { label: 'Scans', value: '14.2k', icon: Fingerprint, colorClass: 'text-indigo-400' },
    { label: 'On Time', value: '98%', icon: Clock, colorClass: 'text-sky-400' },
  ];

  return (
    <AuthLayout
      portalName="Attendance Cell"
      description="Real-time attendance capture, biometric tracking, absentee alerts, and daily reconciliation for every class."
      icon={CalendarCheck}
      accentClass="from-sky-500 to-indigo-400"
      blobColors={['bg-sky-500/20', 'bg-indigo-400/15']}
      illustration={<AttendanceIllustration />}
      stats={stats}
    >
      <LoginCard
        portalName="Attendance"
        forgotPasswordHref="/forgot-password/attendance"
        dashboardHref="/attendance/dashboard"
        accentClass="from-sky-500 to-indigo-400"
        onSubmit={handleLogin}
        isLoading={isLoading}
      />
    </AuthLayout>
  );
}

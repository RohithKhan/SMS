'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileCheck2, Award, BookOpenCheck, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { LoginCard } from '@/components/auth/login-card';
import { motion } from 'framer-motion';

function ExaminationIllustration() {
  return (
    <motion.svg
      viewBox="0 0 480 480"
      fill="none"
      className="h-full w-full animate-float-slow"
      aria-hidden
    >
      <g stroke="currentColor" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" strokeLinejoin="round" className="text-rose-500">
        {/* Main Document / Exam Paper */}
        <rect x="150" y="100" width="180" height="260" rx="4" className="text-pink-400" />
        
        {/* Lines representing text */}
        <line x1="170" y1="140" x2="310" y2="140" opacity="0.4" />
        <line x1="170" y1="156" x2="270" y2="156" opacity="0.4" />
        
        {/* Multiple Choice Bubbles */}
        <circle cx="180" cy="200" r="6" opacity="0.3" />
        <circle cx="210" cy="200" r="6" fill="currentColor" opacity="0.8" />
        <circle cx="240" cy="200" r="6" opacity="0.3" />
        <circle cx="270" cy="200" r="6" opacity="0.3" />
        
        <circle cx="180" cy="230" r="6" opacity="0.3" />
        <circle cx="210" cy="230" r="6" opacity="0.3" />
        <circle cx="240" cy="230" r="6" opacity="0.3" />
        <circle cx="270" cy="230" r="6" fill="currentColor" opacity="0.8" />
        
        <circle cx="180" cy="260" r="6" fill="currentColor" opacity="0.8" />
        <circle cx="210" cy="260" r="6" opacity="0.3" />
        <circle cx="240" cy="260" r="6" opacity="0.3" />
        <circle cx="270" cy="260" r="6" opacity="0.3" />

        {/* Grading Mark */}
        <path d="M260 300 L275 320 L320 280" strokeWidth="4" className="text-rose-500" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="340" cy="270" r="24" opacity="0.2" className="text-pink-400" />
        <text x="340" y="276" fontSize="16" fontWeight="bold" fill="currentColor" textAnchor="middle" opacity="0.7">A+</text>
        
        {/* Security / Seal overlay */}
        <path d="M100 360 L140 330 L180 360 L140 390 Z" opacity="0.4" />
        <circle cx="140" cy="360" r="12" fill="currentColor" opacity="0.2" />
      </g>
    </motion.svg>
  );
}

export default function ExaminationLogin() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      router.push('/examination/dashboard');
    }, 1500);
  };

  const stats = [
    { label: 'Exams', value: '450+', icon: BookOpenCheck, colorClass: 'text-rose-500' },
    { label: 'Results', value: '12.5k', icon: Award, colorClass: 'text-pink-500' },
    { label: 'Secure', value: '100%', icon: ShieldCheck, colorClass: 'text-rose-400' },
  ];

  return (
    <AuthLayout
      portalName="Examination Cell"
      description="Design timetables, publish results, grade assessments, and maintain strict academic integrity across all evaluations."
      icon={FileCheck2}
      accentClass="from-rose-500 to-pink-400"
      blobColors={['bg-rose-500/20', 'bg-pink-400/15']}
      illustration={<ExaminationIllustration />}
      stats={stats}
    >
      <LoginCard
        portalName="Examination"
        forgotPasswordHref="/forgot-password/examination"
        dashboardHref="/examination/dashboard"
        accentClass="from-rose-500 to-pink-400"
        onSubmit={handleLogin}
        isLoading={isLoading}
      />
    </AuthLayout>
  );
}

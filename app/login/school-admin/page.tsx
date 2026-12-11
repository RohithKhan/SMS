'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Building2, Users, BookOpen, Clock } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { LoginCard } from '@/components/auth/login-card';
import { motion } from 'framer-motion';

function SchoolAdminIllustration() {
  return (
    <motion.svg
      viewBox="0 0 480 480"
      fill="none"
      className="h-full w-full animate-float-slow"
      aria-hidden
    >
      <g stroke="currentColor" strokeWidth="1.2" opacity="0.6" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
        {/* Main Campus Building */}
        <rect x="120" y="200" width="240" height="180" rx="4" />
        <rect x="150" y="160" width="180" height="40" rx="3" />
        
        {/* Roof Structure */}
        <path d="M140 160 L240 110 L340 160" />
        
        {/* Decorative Flag */}
        <line x1="240" y1="110" x2="240" y2="70" />
        <path d="M240 75 L270 85 L240 95 Z" fill="currentColor" fillOpacity="0.1" />
        
        {/* Neoclassical Columns */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const x = 140 + i * 28.5 + 10;
          return (
            <g key={i}>
              <line x1={x} y1="200" x2={x} y2="380" opacity="0.3" />
              <rect x={x - 2} y="196" width="4" height="4" />
              <rect x={x - 2} y="380" width="4" height="4" />
            </g>
          );
        })}
        
        {/* Grand Entrance Arch */}
        <path d="M210 380 L210 320 Q240 290 270 320 L270 380" fill="currentColor" fillOpacity="0.05" />
        <line x1="240" y1="305" x2="240" y2="380" opacity="0.4" />
        
        {/* Ground Line */}
        <line x1="60" y1="380" x2="420" y2="380" opacity="0.4" />
        
        {/* Academic Trees (Left & Right) */}
        <g opacity="0.7">
          <circle cx="80" cy="340" r="24" opacity="0.2" className="text-teal-400" />
          <circle cx="90" cy="320" r="18" opacity="0.2" className="text-teal-400" />
          <line x1="85" y1="350" x2="85" y2="380" />
        </g>
        <g opacity="0.7">
          <circle cx="400" cy="340" r="24" opacity="0.2" className="text-teal-400" />
          <circle cx="390" cy="320" r="18" opacity="0.2" className="text-teal-400" />
          <line x1="395" y1="350" x2="395" y2="380" />
        </g>
        
        {/* Operational Nodes overlaying building */}
        <circle cx="240" cy="240" r="12" fill="currentColor" fillOpacity="0.1" />
        <circle cx="240" cy="240" r="3" />
        <line x1="240" y1="228" x2="240" y2="216" strokeDasharray="2 2" />
      </g>
    </motion.svg>
  );
}

export default function SchoolAdminLogin() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email');
    const password = formData.get('password');

    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_URL}/school/login`, {
        email,
        password
      });

      if (res.data?.token) {
        localStorage.setItem('schoolToken', res.data.token);
        setTimeout(() => router.push('/school-admin/dashboard'), 800);
      } else {
        setError('Login failed. Please check your credentials.');
        setIsLoading(false);
      }
    } catch (err: any) {
      console.error('Login error', err);
      setError(err.response?.data?.message || 'An error occurred during login.');
      setIsLoading(false);
    }
  };

  const stats = [
    { label: 'Students', value: '1,250+', icon: Users, colorClass: 'text-emerald-500' },
    { label: 'Classes', value: '42', icon: BookOpen, colorClass: 'text-teal-500' },
    { label: 'Attendance', value: '96%', icon: Clock, colorClass: 'text-emerald-400' },
  ];

  return (
    <AuthLayout
      portalName="School Admin"
      description="Manage students, staff, classes, fees, and daily operations for your institution with enterprise-grade precision."
      icon={Building2}
      accentClass="from-emerald-500 to-teal-400"
      blobColors={['bg-emerald-500/20', 'bg-teal-400/15']}
      illustration={<SchoolAdminIllustration />}
      stats={stats}
    >
      <LoginCard
        portalName="School Admin"
        forgotPasswordHref="/forgot-password/school-admin"
        dashboardHref="/school-admin/dashboard"
        accentClass="from-emerald-500 to-teal-400"
        onSubmit={handleLogin}
        isLoading={isLoading}
        error={error}
      />
    </AuthLayout>
  );
}

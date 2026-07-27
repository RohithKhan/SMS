'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { ShieldCheck, Shield, LineChart, Users, Settings } from 'lucide-react';
import { EnterpriseAuthLayout } from '@/components/auth/enterprise-auth-layout';
import { LoginCard } from '@/components/auth/login-card';

export default function SuperAdminLogin() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email');
    const password = formData.get('password');

    try {
      setIsLoading(true);
      const res = await axios.post(`${process.env.NEXT_PUBLIC_URL}/admin/login`, {
        email,
        password,
      });
      const token = res.data.token || res.data.accessToken || res.data;
      if (token && typeof token === 'string') {
        localStorage.setItem('adminToken', token);
      } else if (res.data.token) {
        localStorage.setItem('adminToken', res.data.token);
      }
      setTimeout(() => router.push('/super-admin/dashboard'), 800);
    } catch (err: any) {
      console.error('Login failed:', err);
      setError(err.response?.data?.message || 'Invalid credentials or server error');
      setIsLoading(false);
    }
  };

  const features = [
    {
      title: 'Enterprise Security',
      description: 'Role-based access, encrypted data, and advanced threat protection.',
      icon: Shield,
      iconBgClass: 'from-blue-600 to-blue-500',
      iconColorClass: 'text-white',
    },
    {
      title: 'Real-time Insights',
      description: 'Live dashboards and analytics across all institutions.',
      icon: LineChart,
      iconBgClass: 'from-emerald-600 to-teal-500',
      iconColorClass: 'text-white',
    },
    {
      title: 'Multi-Institution Management',
      description: 'Manage unlimited campuses, admins, and academic structures.',
      icon: Users,
      iconBgClass: 'from-violet-600 to-fuchsia-500',
      iconColorClass: 'text-white',
    },
  ];

  const handleSso = () => {
    // Placeholder for SSO integration
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setError('SSO Provider configuration required.');
    }, 1000);
  };

  return (
    <EnterpriseAuthLayout
      badgeText="Super Admin Portal"
      headlinePrefix="Control. Monitor."
      headlineHighlight="Elevate"
      description="A unified command center to manage institutions, users, academics, finance, and system security seamlessly."
      features={features}
      trustTitle="Trusted by 120+ institutions worldwide"
      trustDescription="Powering education for 450K+ students"
    >
      <LoginCard
        portalName="Super Admin"
        forgotPasswordHref="/forgot-password/super-admin"
        dashboardHref="/super-admin/dashboard"
        onSubmit={handleLogin}
        isLoading={isLoading}
        error={error}
        icon={ShieldCheck}
        title={
          <>
            Welcome Back,<br/>
            <span className="text-blue-600 dark:text-blue-400">Super Administrator</span>
          </>
        }
        description="Sign in to access the Scholara Super Admin Portal"
        showSso={true}
        onSsoClick={handleSso}
      />
    </EnterpriseAuthLayout>
  );
}

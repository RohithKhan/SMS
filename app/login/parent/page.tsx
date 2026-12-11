'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Eye,
  EyeOff,
  GraduationCap,
  Heart,
  Loader2,
  Lock,
  User,
  Users,
} from 'lucide-react';
import { BlueprintGrid, GradientBlob } from '@/components/site/backgrounds';
import { ThemeSwitcher } from '@/components/site/theme-switcher';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ParentLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'activate'>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [actIdentifier, setActIdentifier] = useState('');
  const [actVerification, setActVerification] = useState('');
  const [actPassword, setActPassword] = useState('');

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_URL}/parent/login`, {
        identifier,
        password,
      });

      if (res.data?.token) {
        localStorage.setItem('parentToken', res.data.token);
        localStorage.removeItem('parentSelectedStudentId');
        router.push('/parent/dashboard');
      } else {
        setError('Login failed. Please check your credentials.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'An error occurred during login.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleActivate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_URL}/parent/activate`, {
        identifier: actIdentifier,
        dobOrAdmission: actVerification,
        password: actPassword,
      });

      if (res.data?.token) {
        localStorage.setItem('parentToken', res.data.token);
        localStorage.removeItem('parentSelectedStudentId');
        router.push('/parent/dashboard');
      } else {
        setError('Activation failed.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not save parent password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="grid min-h-screen lg:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-surface-2 lg:flex">
          <BlueprintGrid className="opacity-20" />
          <GradientBlob className="-top-24 -left-16 h-[32rem] w-[32rem]" color="bg-orange-500/20" />
          <GradientBlob className="bottom-0 right-0 h-[26rem] w-[26rem]" color="bg-amber-400/15" delay={4} />

          <div className="relative z-10 flex h-full flex-col justify-between p-12">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-white shadow-md">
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
                <g stroke="hsl(30 80% 50%)" strokeWidth="1.2" opacity="0.55" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="110" y="110" width="260" height="260" rx="12" />
                  <line x1="110" y1="150" x2="370" y2="150" />
                  <circle cx="132" cy="130" r="6" />
                  <line x1="150" y1="130" x2="220" y2="130" opacity="0.5" />
                  <circle cx="240" cy="200" r="34" opacity="0.4" />
                  <circle cx="240" cy="194" r="10" opacity="0.6" />
                  <path d="M222 214 Q240 200 258 214" opacity="0.5" />
                  <circle cx="266" cy="196" r="6" opacity="0.5" />
                  <path d="M260 206 Q266 200 272 206" opacity="0.4" />
                  <line x1="140" y1="262" x2="180" y2="262" opacity="0.5" />
                  <rect x="140" y="270" width="200" height="8" rx="4" opacity="0.3" />
                  <rect x="140" y="270" width="170" height="8" rx="4" opacity="0.6" />
                  <line x1="140" y1="296" x2="172" y2="296" opacity="0.5" />
                  <rect x="140" y="304" width="200" height="8" rx="4" opacity="0.3" />
                  <rect x="140" y="304" width="140" height="8" rx="4" opacity="0.6" />
                  <line x1="140" y1="330" x2="168" y2="330" opacity="0.5" />
                  <rect x="140" y="338" width="200" height="8" rx="4" opacity="0.3" />
                  <rect x="140" y="338" width="185" height="8" rx="4" opacity="0.6" />
                  <path d="M340 350 C340 345 348 345 348 352 C348 345 356 345 356 352 C356 360 348 366 348 366 C348 366 340 360 340 352 Z" opacity="0.5" />
                </g>
              </motion.svg>
            </div>

            <div className="max-w-md">
              <div className="flex gap-5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-orange-500" /> Attendance</span>
                <span className="flex items-center gap-1.5"><Award className="h-4 w-4 text-amber-500" /> Exam Results</span>
                <span className="flex items-center gap-1.5"><Heart className="h-4 w-4 text-orange-400" /> Direct Messaging</span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative flex items-center justify-center overflow-hidden px-4 py-12 sm:px-8">
          <GradientBlob className="-top-20 right-0 h-72 w-72" color="bg-orange-500/15" />
          <GradientBlob className="bottom-0 -left-16 h-64 w-64" color="bg-amber-400/10" delay={4} />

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
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-white shadow-md">
                <Users className="h-6 w-6" />
              </span>
              <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                Welcome to the Parent Portal
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Sign in with your child&apos;s Roll Number &amp; Date of Birth, or your Parent Email &amp; Password.
              </p>
            </motion.div>

            <div className="mt-5 flex gap-2">
              <Button
                type="button"
                variant={mode === 'login' ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setError('');
                  setMode('login');
                }}
              >
                Sign In
              </Button>
              <Button
                type="button"
                variant={mode === 'activate' ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setError('');
                  setMode('activate');
                }}
              >
                Set Custom Password
              </Button>
            </div>

            <div className="mt-5">
              {error && (
                <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              {mode === 'login' ? (
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  className="glass-strong relative w-full max-w-md rounded-3xl p-8 premium-shadow-lg sm:p-10"
                >
                  <div className="mb-6 h-1.5 w-16 rounded-full bg-gradient-to-r from-orange-500 to-amber-400" />
                  <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="identifier">Student Roll No or Parent Email</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="identifier"
                          type="text"
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="e.g. ROLL101 or parent@school.edu"
                          className="pl-9"
                          required
                          disabled={isLoading}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password">Date of Birth (DOB) or Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="password"
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="YYYY-MM-DD / DD-MM-YYYY or password"
                          className="pl-9 pr-9"
                          required
                          disabled={isLoading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <Button type="submit" size="lg" className="group w-full" disabled={isLoading}>
                      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Sign in to Parent Portal
                      {!isLoading && (
                        <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      )}
                    </Button>
                  </form>

                  <p className="mt-5 text-center text-xs text-muted-foreground">
                    Tip: Enter your child&apos;s <strong>Roll Number</strong> and{' '}
                    <strong>Date of Birth</strong> (e.g. <code className="text-foreground">2015-05-14</code> or{' '}
                    <code className="text-foreground">14-05-2015</code>) to access their records immediately.
                  </p>
                </motion.div>
              ) : (
                <form
                  onSubmit={handleActivate}
                  className="glass-strong space-y-4 rounded-3xl p-8 premium-shadow-lg"
                >
                  <div className="h-1.5 w-16 rounded-full bg-gradient-to-r from-orange-500 to-amber-400" />
                  <div className="space-y-1.5">
                    <Label>Student Roll Number or Parent Email</Label>
                    <Input
                      required
                      value={actIdentifier}
                      onChange={(e) => setActIdentifier(e.target.value)}
                      placeholder="e.g. ROLL101 or parent@example.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Student DOB (YYYY-MM-DD) or Admission Number</Label>
                    <Input
                      required
                      value={actVerification}
                      onChange={(e) => setActVerification(e.target.value)}
                      placeholder="e.g. 2015-05-14 or ADM20260500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>New Custom Password</Label>
                    <Input
                      type="password"
                      minLength={6}
                      required
                      value={actPassword}
                      onChange={(e) => setActPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                    Save Password &amp; Sign In
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

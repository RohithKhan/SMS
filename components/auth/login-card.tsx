'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Lock, Mail, Eye, EyeOff, Loader2, AlertCircle, CheckCircle2, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export interface LoginCardProps {
  portalName: string;
  forgotPasswordHref: string;
  dashboardHref: string;
  accentClass?: string;
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void;
  isLoading?: boolean;
  error?: string;
  
  // New Optional Enterprise Props
  title?: string | React.ReactNode;
  description?: string;
  icon?: React.ElementType;
  showSso?: boolean;
  onSsoClick?: () => void;
  className?: string;
}

export function LoginCard({
  portalName,
  forgotPasswordHref,
  dashboardHref,
  accentClass = 'from-primary to-chart-2',
  onSubmit,
  isLoading,
  error,
  title,
  description,
  icon: Icon,
  showSso,
  onSsoClick,
  className,
}: LoginCardProps) {
  const [showPassword, setShowPassword] = React.useState(false);
  const [capsLockActive, setCapsLockActive] = React.useState(false);
  const [isSuccess, setIsSuccess] = React.useState(false);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      setCapsLockActive(e.getModifierState('CapsLock'));
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (onSubmit) {
      onSubmit(e);
    } else {
      // Default mock behavior
      setIsSuccess(true);
      setTimeout(() => {
        window.location.href = dashboardHref;
      }, 800);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "glass-strong relative w-full rounded-[32px] p-8 sm:p-10 premium-shadow-lg transition-all duration-300 hover:shadow-xl bg-white/95 dark:bg-zinc-950/95 border border-black/5 dark:border-white/5",
        className
      )}
    >
      {/* Optional Embedded Header for Enterprise Layout */}
      {title && (
        <div className="flex flex-col items-center text-center mb-8">
          {Icon && (
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50/50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/20">
              <Icon className="h-7 w-7" />
            </div>
          )}
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mb-2">
            {title}
          </h2>
          {description && (
            <p className="text-sm text-muted-foreground max-w-sm">
              {description}
            </p>
          )}
        </div>
      )}

      {/* Legacy Accent Bar (only show if no title is provided, retaining original AuthLayout look) */}
      {!title && (
        <div className={cn('mb-6 h-1.5 w-16 rounded-full bg-gradient-to-r', accentClass)} />
      )}

      <AnimatePresence mode="wait">
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -10 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -10 }}
            className="mb-6 overflow-hidden rounded-xl bg-destructive/10 border border-destructive/20 p-4"
          >
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
              <p className="text-sm font-medium text-destructive">{error}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
          <div className="relative group">
            <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-blue-500/30 to-cyan-400/30 opacity-0 blur transition duration-500 group-focus-within:opacity-100" />
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-foreground" />
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="name@institution.edu"
                className="pl-12 h-12 rounded-xl bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 focus-visible:ring-1 transition-all"
                required
                disabled={isLoading || isSuccess}
                autoComplete="email"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-sm font-medium">Password</Label>
          </div>
          <div className="relative group">
            <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-blue-500/30 to-cyan-400/30 opacity-0 blur transition duration-500 group-focus-within:opacity-100" />
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-foreground" />
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className="pl-12 pr-12 h-12 rounded-xl bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 focus-visible:ring-1 transition-all"
                required
                disabled={isLoading || isSuccess}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
          <AnimatePresence>
            {capsLockActive && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="text-[11px] font-medium text-amber-500 flex items-center gap-1.5 mt-1.5"
              >
                <AlertCircle className="h-3 w-3" />
                Caps Lock is on
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2.5">
            <Checkbox id="remember" className="rounded-[4px] data-[state=checked]:bg-blue-600 data-[state=checked]:text-white data-[state=checked]:border-blue-600" />
            <Label htmlFor="remember" className="text-sm font-normal text-muted-foreground cursor-pointer select-none">
              Keep me signed in for 30 days
            </Label>
          </div>
          <Link href={forgotPasswordHref} className="text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:underline transition-colors">
            Forgot password?
          </Link>
        </div>

        <Button 
          type="submit" 
          size="lg" 
          className={cn(
            "group w-full h-12 text-sm font-semibold transition-all relative overflow-hidden rounded-xl bg-gradient-to-r hover:opacity-90 shadow-md",
            isSuccess ? "bg-green-500 hover:bg-green-600 text-white" : "from-blue-600 to-cyan-500 text-white border-0"
          )}
          disabled={isLoading || isSuccess}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
          
          {isLoading ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          ) : isSuccess ? (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex items-center"
            >
              <CheckCircle2 className="mr-2 h-5 w-5" />
              Authenticated
            </motion.div>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <Lock className="h-4 w-4" />
              Sign in to {portalName}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          )}
        </Button>
      </form>

      

      {/* Embedded Help Card for Enterprise layout */}
      

      {/* Legacy footer (hide if enterprise mode is on) */}
      
    </motion.div>
  );
}

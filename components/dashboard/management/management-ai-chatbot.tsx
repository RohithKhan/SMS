'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  AlertTriangle,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  SquarePen,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useVoiceAssistant } from '@/components/dashboard/use-voice-assistant';
import {
  VoiceMicButton,
  VoiceSpeakerToggle,
  VoiceSpeakReplyButton,
  WakeWordToggle,
} from '@/components/dashboard/voice-controls';
import { cn } from '@/lib/utils';

interface ChatHighlight {
  label: string;
  value: string;
}

interface ChatAction {
  label: string;
  href: string;
}

export interface ManagementDashboardFilterPayload {
  reset?: boolean;
  classId?: string;
  rangePreset?: 'today' | '7d' | '30d' | 'all';
  summary?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  highlights?: ChatHighlight[];
  actions?: ChatAction[];
  appliedFilterSummary?: string;
}

export interface ManagementOverviewMetrics {
  totalStudents: number;
  activeStudents: number;
  inactiveStudents: number;
  maleStudents: number;
  femaleStudents: number;
  otherStudents: number;
  totalClasses: number;
  assignedClasses: number;
  unassignedClasses: number;
  totalStaff: number;
  activeStaff: number;
  blockedStaff: number;
  attendanceRate: number;
  todayAttendanceRate: number;
  todayAttendanceRecords: number;
  morningRate: number;
  afternoonRate: number;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalSessions: number;
  pendingLeaves: number;
  approvedLeaves: number;
  rejectedLeaves: number;
}

interface ManagementAiChatbotProps {
  profileName: string;
  schoolName?: string;
  overview: ManagementOverviewMetrics;
  isLoadingDashboard: boolean;
  externalTrigger?: { id: number; prompt: string } | null;
  onRefreshDashboard: () => void;
  onApplyFilter?: (filter: ManagementDashboardFilterPayload) => void;
}

const SUGGESTED_QUESTIONS = [
  "What's the school performance summary today?",
  'Which classes are unassigned or need teachers?',
  'Give me a staff and student enrollment breakdown',
];

export function ManagementAiChatbot({
  profileName,
  schoolName,
  overview,
  isLoadingDashboard,
  externalTrigger,
  onRefreshDashboard,
  onApplyFilter,
}: ManagementAiChatbotProps) {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showQuickPrompts, setShowQuickPrompts] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const lastExternalIdRef = useRef<number | null>(null);
  const sendMessageRef = useRef<(text: string) => void>(() => {});

  const voice = useVoiceAssistant({
    onFinalTranscript: (transcript) => sendMessageRef.current(transcript),
  });

  const firstName = useMemo(() => {
    const trimmed = (profileName || 'there').trim();
    return trimmed.split(/\s+/)[0] || 'there';
  }, [profileName]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isSending) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
      };

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setShowQuickPrompts(false);
      setIsSending(true);

      try {
        const token = localStorage.getItem('managementToken');
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/management/ai/chat`,
          { message: text },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const dashboardFilter: ManagementDashboardFilterPayload | undefined = res.data?.dashboardFilter;
        if (dashboardFilter && onApplyFilter) {
          onApplyFilter(dashboardFilter);
        }

        const replyText = res.data?.reply || 'No insights available right now.';
        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
          highlights: res.data?.highlights || [],
          actions: res.data?.actions || [],
          appliedFilterSummary: dashboardFilter?.summary,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        voice.speak(replyText);
      } catch (error: any) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('managementToken');
          router.push('/login/management');
          return;
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text:
              error.response?.data?.message ||
              'Could not reach the management AI service. Please try again.',
          },
        ]);
      } finally {
        setIsSending(false);
      }
    },
    [isSending, onApplyFilter, router, voice]
  );

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  }, [sendMessage]);

  useEffect(() => {
    if (
      externalTrigger &&
      externalTrigger.id !== lastExternalIdRef.current &&
      externalTrigger.prompt.trim()
    ) {
      lastExternalIdRef.current = externalTrigger.id;
      sendMessage(externalTrigger.prompt);
    }
  }, [externalTrigger, sendMessage]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handleResetChat = () => {
    setMessages([]);
    setInput('');
    setShowQuickPrompts(false);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Top Bar */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-3.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 text-white shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="truncate font-display text-sm font-semibold tracking-tight">AI Assistant</span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
            Live
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <WakeWordToggle
            supported={voice.isSpeechSupported}
            enabled={voice.wakeWordEnabled}
            isListening={voice.isListening}
            onToggle={voice.toggleWakeWord}
          />
          <VoiceSpeakerToggle
            supported={voice.isTtsSupported}
            enabled={voice.voiceOutputEnabled}
            isSpeaking={voice.isSpeaking}
            onToggle={voice.toggleVoiceOutput}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={handleResetChat}
            title="New conversation"
            aria-label="New conversation"
          >
            <SquarePen className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={onRefreshDashboard}
            disabled={isLoadingDashboard}
            title="Refresh live data"
            aria-label="Refresh live data"
          >
            <RefreshCw className={cn('h-4 w-4', isLoadingDashboard && 'animate-spin')} />
          </Button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-5">
        {messages.length === 0 ? (
          <div className="space-y-5">
            <div>
              <h2 className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 bg-clip-text font-display text-xl font-semibold leading-snug text-transparent">
                Hi {firstName}, ask any management question
              </h2>
              {schoolName && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Connected to live records for {schoolName}
                </p>
              )}
            </div>

            {/* Suggested Question Cards */}
            <div className="space-y-2">
              {SUGGESTED_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => sendMessage(question)}
                  className="group flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-left text-xs font-medium text-foreground/90 transition-all hover:border-amber-500/40 hover:bg-accent/60"
                >
                  <span className="leading-snug">{question}</span>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors group-hover:text-amber-500">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>

            {/* Explore what's possible */}
            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-medium text-muted-foreground">Explore what&apos;s possible</p>
              <div className="flex flex-col items-start gap-2">
                <button
                  type="button"
                  onClick={() => router.push('/management/dashboard/class')}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  <BookOpen className="h-3.5 w-3.5 text-amber-500" />
                  Manage classes
                  {overview.unassignedClasses > 0 && (
                    <Badge
                      variant="secondary"
                      className="ml-0.5 h-4 rounded-full px-1.5 text-[10px]"
                    >
                      {overview.unassignedClasses} open
                    </Badge>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => router.push('/management/dashboard/student')}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  <GraduationCap className="h-3.5 w-3.5 text-orange-500" />
                  Browse students ({overview.totalStudents})
                </button>

                <button
                  type="button"
                  onClick={() => router.push('/management/dashboard/staff')}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  <Users className="h-3.5 w-3.5 text-rose-500" />
                  Review staff ({overview.totalStaff})
                </button>

                <button
                  type="button"
                  onClick={() =>
                    sendMessage(
                      'Give me a comprehensive executive overview of students, classes, staff, attendance rate, and pending leaves.'
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  <Compass className="h-3.5 w-3.5 text-amber-500" />
                  Deep Search
                </button>
              </div>
            </div>

            {/* Live Institutional Signals */}
            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Live Executive Signals
              </p>

              <div className="space-y-2">
                <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card/80 p-3 text-xs">
                  {overview.unassignedClasses > 0 ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {overview.unassignedClasses > 0
                        ? `${overview.unassignedClasses} class${overview.unassignedClasses > 1 ? 'es' : ''} without a class teacher`
                        : 'All classes have assigned teachers'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {overview.assignedClasses}/{overview.totalClasses} classes assigned
                    </p>
                  </div>
                </div>

                {overview.blockedStaff > 0 && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/5 p-3 text-xs">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-rose-700 dark:text-rose-400">
                        {overview.blockedStaff} blocked staff account{overview.blockedStaff > 1 ? 's' : ''}
                      </p>
                      <button
                        type="button"
                        onClick={() => router.push('/management/dashboard/staff')}
                        className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                      >
                        Review staff directory <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card/80 p-3 text-xs">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      Attendance at {overview.attendanceRate}%
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Today: {overview.todayAttendanceRate}% · {overview.pendingLeaves} pending leave(s)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  'flex flex-col gap-1.5',
                  msg.role === 'user' ? 'items-end' : 'items-start'
                )}
              >
                {msg.role === 'user' ? (
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2.5 text-xs leading-relaxed text-primary-foreground shadow-sm">
                    {msg.text}
                  </div>
                ) : (
                  <div className="w-full rounded-2xl border border-border bg-card p-3.5 text-xs shadow-sm">
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5" /> Management AI
                      </span>
                      <div className="flex items-center gap-1.5">
                        {msg.appliedFilterSummary && (
                          <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-[10px] text-amber-600 dark:text-amber-400">
                            {msg.appliedFilterSummary}
                          </Badge>
                        )}
                        <VoiceSpeakReplyButton
                          supported={voice.isTtsSupported}
                          isSpeaking={voice.isSpeaking}
                          onSpeak={() => voice.speak(msg.text, true)}
                          onStop={voice.stopSpeaking}
                        />
                      </div>
                    </div>
                    <p className="whitespace-pre-line leading-relaxed text-foreground/95">{msg.text}</p>

                    {msg.highlights && msg.highlights.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {msg.highlights.map((h) => (
                          <div
                            key={`${msg.id}-${h.label}`}
                            className="rounded-lg border border-border bg-surface-2 px-2.5 py-1 text-[11px]"
                          >
                            <span className="text-muted-foreground">{h.label}: </span>
                            <span className="font-semibold text-foreground">{h.value}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border/60 pt-2.5">
                        {msg.actions.map((act) => (
                          <button
                            key={`${msg.id}-${act.label}`}
                            type="button"
                            onClick={() => router.push(act.href)}
                            className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
                          >
                            {act.label}
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {isSending && (
              <div className="flex items-center gap-2 rounded-2xl border border-border bg-card px-3.5 py-3 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
                Analyzing school metrics…
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>
        )}
      </div>

      {/* Bottom "Ask anything" Composer */}
      <div className="shrink-0 border-t border-border/70 p-4">
        {showQuickPrompts && (
          <div className="mb-2 flex flex-wrap gap-1.5 rounded-xl border border-border bg-card p-2 shadow-sm">
            {[
              'Staff breakdown',
              'Student enrollment summary',
              'Attendance overview',
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[11px] hover:bg-accent"
              >
                <Search className="h-3 w-3 text-amber-500" />
                {q}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="rounded-2xl border border-border bg-card p-3 shadow-sm transition-colors focus-within:border-amber-500/50"
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage(input);
              }
            }}
            placeholder="Ask anything about classes, students, or staff…"
            className="w-full resize-none bg-transparent text-xs leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
          />

          {(voice.isListening || voice.wakeWordEnabled || voice.voiceError) && (
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              {voice.isListening ? (
                <span className="font-medium text-rose-500">
                  Listening… {voice.interimTranscript ? `"${voice.interimTranscript}"` : 'Speak now'}
                </span>
              ) : voice.voiceError ? (
                <span className="text-destructive">{voice.voiceError}</span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400">
                  Armed · Say &ldquo;Hey Scholara&rdquo; to speak
                </span>
              )}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowQuickPrompts((prev) => !prev)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                title="Quick prompts"
                aria-label="Toggle quick prompts"
              >
                <Plus className="h-4 w-4" />
              </button>
              <VoiceMicButton
                supported={voice.isSpeechSupported}
                isListening={voice.isListening}
                disabled={isSending}
                onToggle={voice.toggleListening}
              />
            </div>

            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full transition-all',
                input.trim() && !isSending
                  ? 'bg-primary text-primary-foreground shadow-sm hover:opacity-90'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUp className="h-4 w-4" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

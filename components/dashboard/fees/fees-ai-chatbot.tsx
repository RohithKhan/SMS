'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  AlertTriangle,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  Loader2,
  Plus,
  PlusCircle,
  Receipt,
  RefreshCw,
  Search,
  Sparkles,
  SquarePen,
  Wallet,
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

export interface DashboardFilterPayload {
  reset?: boolean;
  classId?: string;
  classLabel?: string;
  status?: string;
  term?: string;
  category?: string;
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

export interface FeesOverviewMetrics {
  totalBilled: number;
  totalPaid: number;
  totalBalance: number;
  collectionRate: number;
  totalInvoices: number;
  paidInvoices: number;
  partialInvoices: number;
  pendingInvoices: number;
  overdueInvoices: number;
}

interface FeesAiChatbotProps {
  profileName: string;
  overview: FeesOverviewMetrics;
  isLoadingDashboard: boolean;
  externalTrigger?: { id: number; prompt: string } | null;
  onRefreshDashboard: () => void;
  onApplyFilter?: (filter: DashboardFilterPayload) => void;
}

const SUGGESTED_QUESTIONS = [
  'Filter dashboard to overdue invoices',
  'What is our total paid amount and collection rate?',
  'Reset all dashboard filters',
];

export function FeesAiChatbot({
  profileName,
  overview,
  isLoadingDashboard,
  externalTrigger,
  onRefreshDashboard,
  onApplyFilter,
}: FeesAiChatbotProps) {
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

      setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text }]);
      setInput('');
      setShowQuickPrompts(false);
      setIsSending(true);

      try {
        const token = localStorage.getItem('feesToken');
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/fees/ai/chat`,
          { message: text },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const dashboardFilter: DashboardFilterPayload | undefined = res.data?.dashboardFilter;
        if (dashboardFilter && onApplyFilter) {
          onApplyFilter(dashboardFilter);
        }

        const replyText = res.data?.reply || 'No insights available right now.';
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: replyText,
            highlights: res.data?.highlights || [],
            actions: res.data?.actions || [],
            appliedFilterSummary: dashboardFilter?.summary,
          },
        ]);
        voice.speak(replyText);
      } catch (error: any) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('feesToken');
          router.push('/login/fees-management');
          return;
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text:
              error.response?.data?.message ||
              'Could not reach the Fees AI service. Please try again.',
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

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-3.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 via-lime-500 to-teal-500 text-white shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="truncate font-display text-sm font-semibold tracking-tight">Accounts AI</span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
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
            onClick={() => {
              setMessages([]);
              setInput('');
              setShowQuickPrompts(false);
            }}
            title="New conversation"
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
          >
            <RefreshCw className={cn('h-4 w-4', isLoadingDashboard && 'animate-spin')} />
          </Button>
        </div>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-5">
        {messages.length === 0 ? (
          <div className="space-y-5">
            <div>
              <h2 className="bg-gradient-to-r from-emerald-500 via-lime-500 to-teal-500 bg-clip-text font-display text-xl font-semibold leading-snug text-transparent">
                Hi {firstName}, track fees &amp; balances
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Live billed totals, paid amounts, and remaining balances
              </p>
            </div>

            <div className="space-y-2">
              {SUGGESTED_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => sendMessage(question)}
                  className="group flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-left text-xs font-medium text-foreground/90 transition-all hover:border-emerald-500/40 hover:bg-accent/60"
                >
                  <span className="leading-snug">{question}</span>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors group-hover:text-emerald-500">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-medium text-muted-foreground">Quick Actions</p>
              <div className="flex flex-col items-start gap-2">
                <button
                  type="button"
                  onClick={() => router.push('/fees-management/allocate')}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  <PlusCircle className="h-3.5 w-3.5 text-emerald-500" />
                  Allocate fees (Class / Individual)
                </button>

                <button
                  type="button"
                  onClick={() => router.push('/fees-management/ledger')}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  <Receipt className="h-3.5 w-3.5 text-teal-500" />
                  Record payment
                  {overview.pendingInvoices + overview.partialInvoices > 0 && (
                    <Badge variant="secondary" className="ml-0.5 h-4 rounded-full px-1.5 text-[10px]">
                      {overview.pendingInvoices + overview.partialInvoices} open
                    </Badge>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    sendMessage('Give me a full overview of total billed, paid amount, and balance.')
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  <Compass className="h-3.5 w-3.5 text-lime-500" />
                  Collection Summary
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Live Ledger Signals
              </p>

              <div className="space-y-2">
                <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card/80 p-3 text-xs">
                  {overview.totalBalance > 0 ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      ${overview.totalBalance.toLocaleString()} balance remaining
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {overview.partialInvoices} partial · {overview.overdueInvoices} overdue
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card/80 p-3 text-xs">
                  <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      ${overview.totalPaid.toLocaleString()} collected ({overview.collectionRate}%)
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      ${overview.totalBilled.toLocaleString()} total allocated ({overview.totalInvoices} invoices)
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
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5" /> Accounts AI
                      </span>
                      <div className="flex items-center gap-1.5">
                        {msg.appliedFilterSummary && (
                          <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-600 dark:text-emerald-400">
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
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
                Analyzing fee ledger…
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-border/70 p-4">
        {showQuickPrompts && (
          <div className="mb-2 flex flex-wrap gap-1.5 rounded-xl border border-border bg-card p-2 shadow-sm">
            {['Paid amount', 'Balance due', 'Collection rate'].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[11px] hover:bg-accent"
              >
                <Search className="h-3 w-3 text-emerald-500" />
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
          className="rounded-2xl border border-border bg-card p-3 shadow-sm transition-colors focus-within:border-emerald-500/50"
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
            placeholder="Ask anything about billed fees, paid totals, or balances…"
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
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full transition-all',
                input.trim() && !isSending
                  ? 'bg-primary text-primary-foreground shadow-sm hover:opacity-90'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

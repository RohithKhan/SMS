'use client';

import { Mic, MicOff, Radio, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function WakeWordToggle({
  supported,
  enabled,
  isListening,
  onToggle,
}: {
  supported: boolean;
  enabled: boolean;
  isListening: boolean;
  onToggle: () => void;
}) {
  if (!supported) return null;

  return (
    <button
      type="button"
      onClick={onToggle}
      title={
        enabled
          ? 'Disable "Hey Scholara" wake word'
          : 'Enable "Hey Scholara" hands-free wake word'
      }
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-[10px] font-semibold transition-colors',
        enabled
          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
          : 'border-border bg-surface-2 text-muted-foreground hover:text-foreground'
      )}
    >
      <Radio className={cn('h-3 w-3 shrink-0', enabled && !isListening && 'animate-pulse')} />
      <span>Hey Scholara</span>
    </button>
  );
}

export function VoiceSpeakerToggle({
  supported,
  enabled,
  isSpeaking,
  onToggle,
}: {
  supported: boolean;
  enabled: boolean;
  isSpeaking: boolean;
  onToggle: () => void;
}) {
  if (!supported) return null;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        'h-7 w-7 shrink-0',
        enabled && 'text-emerald-600 dark:text-emerald-400',
        isSpeaking && 'animate-pulse bg-emerald-500/10'
      )}
      onClick={onToggle}
      title={enabled ? 'Mute AI voice replies' : 'Enable AI voice replies'}
      aria-label={enabled ? 'Mute AI voice replies' : 'Enable AI voice replies'}
    >
      {enabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
    </Button>
  );
}

export function VoiceMicButton({
  supported,
  isListening,
  disabled,
  onToggle,
}: {
  supported: boolean;
  isListening: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      type="button"
      variant={isListening ? 'destructive' : 'ghost'}
      size="icon"
      className={cn(
        'h-7 w-7 rounded-full transition-all',
        isListening && 'animate-pulse shadow-sm'
      )}
      onClick={onToggle}
      disabled={!supported || disabled}
      title={
        !supported
          ? 'Voice input requires Chrome or Edge'
          : isListening
          ? 'Stop listening'
          : 'Speak to AI assistant'
      }
      aria-label={isListening ? 'Stop listening' : 'Speak to AI assistant'}
    >
      {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
    </Button>
  );
}

export function VoiceSpeakReplyButton({
  supported,
  isSpeaking,
  onSpeak,
  onStop,
}: {
  supported: boolean;
  isSpeaking: boolean;
  onSpeak: () => void;
  onStop: () => void;
}) {
  if (!supported) return null;

  return (
    <button
      type="button"
      onClick={isSpeaking ? onStop : onSpeak}
      className="inline-flex h-5 w-5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      title={isSpeaking ? 'Stop speaking' : 'Read aloud'}
      aria-label={isSpeaking ? 'Stop speaking' : 'Read aloud'}
    >
      {isSpeaking ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
    </button>
  );
}

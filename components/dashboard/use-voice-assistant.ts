'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface BrowserSpeechRecognitionResultItem {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionResultItem;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error?: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  lang: string;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

interface UseVoiceAssistantOptions {
  onFinalTranscript: (transcript: string) => void;
}

const WAKE_WORD_REGEX =
  /\b(?:(?:hey|hi|ok(?:ay)?|a|he|hay)\s+(?:scholara|scholar|scolara|scholera|skolar|school\s*ara|school\s*laura|scalar|scala|clara|laura|shola|chola|school)|(?:scholara|scolara|scholera|skolar))\b/i;

function playWakeChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 300);
  } catch {
    // ignore audio chime failures
  }
}

export function useVoiceAssistant({ onFinalTranscript }: UseVoiceAssistantOptions) {
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const [isTtsSupported, setIsTtsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(false);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState('');

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const wakeRecognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const onFinalTranscriptRef = useRef(onFinalTranscript);

  useEffect(() => {
    onFinalTranscriptRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    setIsSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    setIsTtsSupported('speechSynthesis' in window);

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
      if (wakeRecognitionRef.current) {
        try {
          wakeRecognitionRef.current.abort();
        } catch {
          // ignore
        }
        wakeRecognitionRef.current = null;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (rawText: string, force = false) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      if (!force && !voiceOutputEnabled) return;

      const text = rawText.replace(/[•*#`]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!text) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 1.02;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [voiceOutputEnabled]
  );

  const toggleVoiceOutput = useCallback(() => {
    setVoiceOutputEnabled((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeaking();
      }
      return next;
    });
  }, [stopSpeaking]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startActiveListening = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (recognitionRef.current) return;

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError('Voice input is not supported in this browser.');
      return;
    }

    if (wakeRecognitionRef.current) {
      try {
        wakeRecognitionRef.current.abort();
      } catch {
        // ignore
      }
      wakeRecognitionRef.current = null;
    }

    stopSpeaking();
    setVoiceError('');
    setInterimTranscript('');
    setVoiceOutputEnabled(true);

    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    let finalBuffer = '';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res?.[0]?.transcript || '';
        if (res?.isFinal) {
          finalBuffer += `${transcript} `;
        } else {
          interim += transcript;
        }
      }
      setInterimTranscript(interim.trim());
      if (finalBuffer.trim()) {
        const cleaned = finalBuffer.trim();
        finalBuffer = '';
        setInterimTranscript('');
        setIsListening(false);
        onFinalTranscriptRef.current(cleaned);
      }
    };

    recognition.onerror = (event) => {
      const code = event?.error || 'unknown';
      if (code !== 'aborted' && code !== 'no-speech') {
        setVoiceError(`Microphone error: ${code}`);
      }
      setIsListening(false);
      setInterimTranscript('');
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setVoiceError('Could not start microphone capture.');
      setIsListening(false);
      recognitionRef.current = null;
    }
  }, [stopSpeaking]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startActiveListening();
    }
  }, [isListening, startActiveListening, stopListening]);

  const toggleWakeWord = useCallback(() => {
    setVoiceError('');
    setWakeWordEnabled((prev) => !prev);
  }, []);

  // Background wake-word recognizer ("Hey Scholara")
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!wakeWordEnabled || !isSpeechSupported || isListening || isSpeaking) {
      if (wakeRecognitionRef.current) {
        try {
          wakeRecognitionRef.current.abort();
        } catch {
          // ignore
        }
        wakeRecognitionRef.current = null;
      }
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) return;

    let cancelled = false;
    let restartTimer: ReturnType<typeof setTimeout> | null = null;

    const startWakeListener = () => {
      if (cancelled || wakeRecognitionRef.current) return;
      const wakeRec = new Recognition();
      wakeRec.continuous = true;
      wakeRec.interimResults = true;
      wakeRec.maxAlternatives = 3;
      wakeRec.lang = 'en-US';

      wakeRec.onresult = (event) => {
        const startIdx = Math.max(0, event.resultIndex - 2);
        const candidates: Array<{ text: string; isFinal: boolean }> = [];

        // Build sliding-window combined transcript (catches "Hey" + "Scholara" split across chunks)
        let combined = '';
        let combinedFinal = true;
        for (let i = startIdx; i < event.results.length; i++) {
          const res = event.results[i];
          if (!res) continue;
          if (!res.isFinal) combinedFinal = false;
          const primary = (res[0]?.transcript || '').trim();
          if (primary) combined += `${primary} `;

          // Also check all speech alternatives on each result (helps low-volume recognition)
          const altCount = Math.min(res.length || 1, 3);
          for (let a = 0; a < altCount; a++) {
            const altText = (res[a]?.transcript || '').trim();
            if (altText) candidates.push({ text: altText, isFinal: res.isFinal });
          }
        }
        if (combined.trim()) {
          candidates.unshift({ text: combined.trim(), isFinal: combinedFinal });
        }

        for (const cand of candidates) {
          const match = cand.text.match(WAKE_WORD_REGEX);
          if (!match) continue;

          const afterWake = cand.text.slice((match.index ?? 0) + match[0].length).trim();

          try {
            wakeRec.abort();
          } catch {
            // ignore
          }
          wakeRecognitionRef.current = null;
          playWakeChime();
          setVoiceOutputEnabled(true);

          if (cand.isFinal && afterWake.length >= 3) {
            onFinalTranscriptRef.current(afterWake);
          } else {
            startActiveListening();
          }
          return;
        }
      };

      wakeRec.onerror = (event) => {
        const code = event?.error || '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceError('Microphone permission denied for "Hey Scholara".');
          setWakeWordEnabled(false);
        }
      };

      wakeRec.onend = () => {
        wakeRecognitionRef.current = null;
        if (!cancelled) {
          restartTimer = setTimeout(startWakeListener, 350);
        }
      };

      wakeRecognitionRef.current = wakeRec;
      try {
        wakeRec.start();
      } catch {
        wakeRecognitionRef.current = null;
      }
    };

    startWakeListener();

    return () => {
      cancelled = true;
      if (restartTimer) clearTimeout(restartTimer);
      if (wakeRecognitionRef.current) {
        try {
          wakeRecognitionRef.current.abort();
        } catch {
          // ignore
        }
        wakeRecognitionRef.current = null;
      }
    };
  }, [wakeWordEnabled, isSpeechSupported, isListening, isSpeaking, startActiveListening]);

  return {
    isSpeechSupported,
    isTtsSupported,
    isListening,
    isSpeaking,
    voiceOutputEnabled,
    wakeWordEnabled,
    interimTranscript,
    voiceError,
    toggleListening,
    toggleVoiceOutput,
    toggleWakeWord,
    speak,
    stopSpeaking,
  };
}

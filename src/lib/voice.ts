import { useCallback, useEffect, useRef, useState } from "react";

/** Browser-native voice (Web Speech API). No server, no API key. */

// Minimal typings — the Web Speech API is not in lib.dom for every TS version.
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const SPEAK_KEY = "sentinel.speakReplies";

export function useVoice(onTranscript: (text: string, final: boolean) => void) {
  const [canListen, setCanListen] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakReplies, setSpeakRepliesState] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const cbRef = useRef(onTranscript);
  cbRef.current = onTranscript;

  useEffect(() => {
    setCanListen(getRecognitionCtor() !== null);
    setCanSpeak(typeof window !== "undefined" && "speechSynthesis" in window);
    try {
      setSpeakRepliesState(window.localStorage.getItem(SPEAK_KEY) === "1");
    } catch {
      /* ignore */
    }
    return () => {
      recRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  const setSpeakReplies = useCallback((on: boolean) => {
    setSpeakRepliesState(on);
    try {
      window.localStorage.setItem(SPEAK_KEY, on ? "1" : "0");
    } catch {
      /* ignore */
    }
    if (!on && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError("This browser has no speech recognition. Try Chrome or Edge.");
      return;
    }
    setError(null);
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      let text = "";
      let final = false;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (!r) continue;
        text += r[0].transcript;
        if (r.isFinal) final = true;
      }
      cbRef.current(text, final);
    };
    rec.onerror = (e) => {
      setError(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Microphone permission was blocked."
          : e.error === "no-speech"
            ? "Didn't hear anything."
            : `Voice input error: ${e.error}`,
      );
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }, []);

  const stopListening = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  const speak = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    // Drop the "Modules included…" header line and warning glyphs; read the body only.
    const clean = text.replace(/^Modules included:.*\n+/m, "").replace(/[⚠*_`#]/g, "").trim();
    if (!clean) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(clean));
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  return {
    canListen,
    canSpeak,
    listening,
    speakReplies,
    setSpeakReplies,
    error,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}

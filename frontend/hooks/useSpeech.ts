"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useSpeech(muted: boolean) {
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const unlock = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    // Prime speechSynthesis on first user gesture for mobile Safari/Chrome
    try {
      const silent = new SpeechSynthesisUtterance("");
      silent.volume = 0;
      window.speechSynthesis.speak(silent);
      window.speechSynthesis.cancel();
    } catch {
      // Ignore if browser restricts speechSynthesis
    }
  }, []);

  const speak = useCallback(
    (text: string) => {
      stop();
      if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "id-ID";
      utter.rate = 0.95;
      utter.pitch = 1.0;
      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      utteranceRef.current = utter;

      timerRef.current = setTimeout(() => {
        try {
          window.speechSynthesis.speak(utter);
        } catch {
          setIsSpeaking(false);
        }
      }, 80);
    },
    [muted, stop]
  );

  useEffect(() => {
    if (muted) {
      // Stop active speech when user mutes
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    }
  }, [muted]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const isAvailable =
    typeof window !== "undefined" && "speechSynthesis" in window;

  return { speak, stop, unlock, isSpeaking, isAvailable };
}

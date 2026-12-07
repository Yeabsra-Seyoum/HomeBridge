'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  STORAGE_KEYS,
  readSession,
  writeSession,
} from '../lib/browser-storage';

export const RESEND_SECONDS = 60;

export function markCodeSent() {
  writeSession(STORAGE_KEYS.resendAt, Date.now() + RESEND_SECONDS * 1000);
}

// Seconds until "Resend code" unlocks. The end time is kept in sessionStorage
// so refreshing the page doesn't reset the countdown.
export function useResendTimer() {
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  useEffect(() => {
    let resendAt = readSession<number>(STORAGE_KEYS.resendAt);
    if (!resendAt || resendAt - Date.now() > RESEND_SECONDS * 1000) {
      markCodeSent();
      resendAt =
        readSession<number>(STORAGE_KEYS.resendAt) ??
        Date.now() + RESEND_SECONDS * 1000;
    }
    const tick = () => {
      const end = readSession<number>(STORAGE_KEYS.resendAt) ?? resendAt;
      setSecondsLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const restart = useCallback(() => {
    markCodeSent();
    setSecondsLeft(RESEND_SECONDS);
  }, []);

  return { secondsLeft, canResend: secondsLeft === 0, restart };
}

export function formatCountdown(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

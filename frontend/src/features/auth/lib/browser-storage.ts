// Every browser-storage key HomeBridge auth and onboarding use, in one place,
// so logout can clear them. No passwords, codes or tokens are ever stored.

export const STORAGE_KEYS = {
  // When the "Resend code" link unlocks again (epoch ms). Not sensitive.
  resendAt: 'hb:otp-resend-at',
  // Onboarding answers in progress, per user, for refresh recovery only.
  onboardingDraft: (userId: string) => `hb:onboarding:${userId}`,
  // Saved preferences read by the For You page (existing key).
  preferences: 'homebridge:preferences',
} as const;

export function readSession<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeSession(key: string, value: unknown) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked; refresh recovery is best effort.
  }
}

export function removeSession(key: string) {
  try {
    window.sessionStorage.removeItem(key);
  } catch {}
}

// Clears everything this device keeps about the signed-in buyer.
export function clearAuthStorage() {
  try {
    for (const key of Object.keys(window.sessionStorage)) {
      if (key.startsWith('hb:')) window.sessionStorage.removeItem(key);
    }
    window.localStorage.removeItem(STORAGE_KEYS.preferences);
    window.dispatchEvent(new Event('homebridge:preferences-change'));
  } catch {}
}

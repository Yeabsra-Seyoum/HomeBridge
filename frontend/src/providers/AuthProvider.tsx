'use client';

import { getToken, useAuth as useClerkAuth, useClerk } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { useToast } from '@/components/Blocks/ToastNotification';
import {
  API_BASE_URL,
  createApiClient,
  type ApiClient,
} from '@/lib/api-client';
import { clearAuthStorage } from '@/features/auth/lib/browser-storage';

const SESSION_EXPIRED_EVENT = 'homebridge:session-expired';

const ApiClientContext = createContext<ApiClient | null>(null);

// Shares one API client. The client only reports a lasting 401 (by event);
// SessionExpiryHandler decides what the UI does about it.
export function AuthProvider({ children }: { children: ReactNode }) {
  const apiClient = useMemo(
    () =>
      createApiClient({
        baseUrl: API_BASE_URL,
        // Clerk's standalone getToken waits for Clerk to load, so the first
        // requests on a page still carry the session token.
        getToken: (options) => getToken(options),
        onUnauthorized: () =>
          window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT)),
      }),
    [],
  );

  return (
    <ApiClientContext.Provider value={apiClient}>
      <SessionExpiryHandler />
      {children}
    </ApiClientContext.Provider>
  );
}

// Signs out, explains why, and sends the user to log in again, coming back
// to the page they were on.
function SessionExpiryHandler() {
  const { isSignedIn } = useClerkAuth();
  const { signOut } = useClerk();
  const { showToast } = useToast();
  const router = useRouter();
  const handling = useRef(false);

  useEffect(() => {
    const onExpired = () => {
      // A guest calling a protected endpoint has no session to end, and
      // several requests failing together should act only once.
      if (!isSignedIn || handling.current) return;
      handling.current = true;

      const next = `${window.location.pathname}${window.location.search}`;
      clearAuthStorage();
      void signOut().finally(() => {
        showToast('Your session ended. Log in again to continue.', 'info');
        router.replace(`/login?next=${encodeURIComponent(next)}`);
        handling.current = false;
      });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [isSignedIn, router, showToast, signOut]);

  return null;
}

export function useApiClient(): ApiClient {
  const client = useContext(ApiClientContext);
  if (!client) throw new Error('useApiClient must be used inside AuthProvider');
  return client;
}

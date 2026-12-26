'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useToast } from '@/components/Blocks/ToastNotification';
import {
  API_BASE_URL,
  createApiClient,
  type ApiClient,
} from '@/lib/api-client';
import { clearAuthStorage } from '@/features/auth/lib/browser-storage';
import { isExpiring } from '@/features/auth/lib/jwt';
import { logout as logoutAction } from '@/features/auth/actions/auth';
import type { AuthStatus, AuthUser, SessionPayload } from '@/types/auth';

const SESSION_EXPIRED_EVENT = 'homebridge:session-expired';

type SessionState = {
  status: AuthStatus;
  user: AuthUser | null;
  onboardingComplete: boolean;
};

type AuthContextValue = SessionState & {
  // Reads the session again, e.g. right after login or sign-up.
  reload: () => Promise<SessionState>;
  logout: () => Promise<void>;
  // The in-memory access token, for connections that can't use the API client
  // (the chat socket). refresh: true replaces a token the backend rejected.
  getAccessToken: (options?: { refresh?: boolean }) => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const ApiClientContext = createContext<ApiClient | null>(null);

async function fetchSession(refresh = false): Promise<SessionPayload> {
  try {
    const response = await fetch(
      `/api/auth/session${refresh ? '?refresh=1' : ''}`,
      { cache: 'no-store', credentials: 'same-origin' },
    );
    if (!response.ok) throw new Error(`session ${response.status}`);
    return (await response.json()) as SessionPayload;
  } catch {
    return { user: null, accessToken: null, onboardingComplete: false };
  }
}

function toState(session: SessionPayload): SessionState {
  return session.user
    ? {
        status: 'authed',
        user: session.user,
        onboardingComplete: session.onboardingComplete,
      }
    : { status: 'guest', user: null, onboardingComplete: false };
}

// Keeps the access token in memory (never in storage) and makes sure only one
// session request runs at a time; concurrent callers share it.
function createSessionStore() {
  let token: string | null = null;
  let pending: Promise<SessionPayload> | null = null;
  const listeners = new Set<(session: SessionPayload) => void>();

  async function load(refresh = false): Promise<SessionPayload> {
    if (!pending || refresh) {
      const request = fetchSession(refresh);
      pending = request;
      void request.finally(() => {
        if (pending === request) pending = null;
      });
    }
    const session = await pending;
    token = session.accessToken;
    listeners.forEach((listener) => listener(session));
    return session;
  }

  return {
    load,
    async getToken(options?: { skipCache?: boolean }) {
      if (!options?.skipCache && token && !isExpiring(token)) return token;
      return (await load(Boolean(options?.skipCache))).accessToken;
    },
    clear() {
      token = null;
    },
    subscribe(listener: (session: SessionPayload) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

// Holds the signed-in user and shares one API client. The session itself is
// in httpOnly cookies.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({
    status: 'loading',
    user: null,
    onboardingComplete: false,
  });
  const [store] = useState(createSessionStore);

  useEffect(() => {
    const unsubscribe = store.subscribe((session) =>
      setState(toState(session)),
    );
    void store.load();
    return unsubscribe;
  }, [store]);

  const reload = useCallback(async () => toState(await store.load()), [store]);

  const logout = useCallback(async () => {
    clearAuthStorage();
    store.clear();
    setState({ status: 'guest', user: null, onboardingComplete: false });
    await logoutAction();
  }, [store]);

  const getAccessToken = useCallback(
    (options?: { refresh?: boolean }) =>
      store.getToken({ skipCache: options?.refresh }),
    [store],
  );

  const apiClient = useMemo(
    () =>
      createApiClient({
        baseUrl: API_BASE_URL,
        getToken: store.getToken,
        onUnauthorized: () =>
          window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT)),
      }),
    [store],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, reload, logout, getAccessToken }),
    [state, reload, logout, getAccessToken],
  );

  return (
    <AuthContext.Provider value={value}>
      <ApiClientContext.Provider value={apiClient}>
        <SessionExpiryHandler />
        {children}
      </ApiClientContext.Provider>
    </AuthContext.Provider>
  );
}

// Signs out, explains why, and sends the user to log in again, coming back
// to the page they were on.
function SessionExpiryHandler() {
  const { status, logout } = useAuthContext();
  const { showToast } = useToast();
  const router = useRouter();
  const handling = useRef(false);

  useEffect(() => {
    const onExpired = () => {
      // A guest calling a protected endpoint has no session to end, and
      // several requests failing together should act only once.
      if (status !== 'authed' || handling.current) return;
      handling.current = true;

      const next = `${window.location.pathname}${window.location.search}`;
      void logout().finally(() => {
        showToast('Your session ended. Log in again to continue.', 'info');
        router.replace(`/login?next=${encodeURIComponent(next)}`);
        handling.current = false;
      });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [status, logout, router, showToast]);

  return null;
}

export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

export function useApiClient(): ApiClient {
  const client = useContext(ApiClientContext);
  if (!client) throw new Error('useApiClient must be used inside AuthProvider');
  return client;
}

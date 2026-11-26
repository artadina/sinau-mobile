import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { ApiError, api, setUnauthorizedHandler } from '../api/client';
import { clearToken, getToken, saveToken } from '../storage/token';

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  business_name: string | null;
  role: 'learner';
  consent_given: boolean;
  consent_at: string | null;
  consent_required: boolean;
};

export type AuthStatus = 'memuat' | 'tamu' | 'perlu_consent' | 'masuk';

type LoginResponse = {
  data: {
    user: AuthUser;
    token: string;
    consent_required: boolean;
  };
};

type MeResponse = {
  data: AuthUser;
};

type ConsentResponse = {
  data: {
    consent_given: boolean;
    consent_at: string;
    consent_required: boolean;
  };
};

type AuthContextValue = {
  user: AuthUser | null;
  status: AuthStatus;
  loadError: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setConsentDone: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Terjadi kendala. Silakan coba lagi.';
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('memuat');
  const [loadError, setLoadError] = useState<string | null>(null);

  const handleUnauthorized = useCallback(async () => {
    await clearToken();
    setUser(null);
    setLoadError(null);
    setStatus('tamu');
  }, []);

  useEffect(
    () => setUnauthorizedHandler(handleUnauthorized),
    [handleUnauthorized]
  );

  const refresh = useCallback(async () => {
    setLoadError(null);
    try {
      const token = await getToken();
      if (!token) {
        setUser(null);
        setStatus('tamu');
        return;
      }

      const response = await api<MeResponse>('/api/me');
      setUser(response.data);
      setStatus(response.data.consent_required ? 'perlu_consent' : 'masuk');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return;
      setLoadError(errorMessage(error));
      throw error;
    }
  }, []);

  useEffect(() => {
    // FR-L03, AB-02: periksa sesi sebelum rute login atau beranda ditampilkan.
    refresh().catch(() => undefined);
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const response = await api<LoginResponse>('/api/login', {
      method: 'POST',
      auth: false,
      body: { email, password },
    });
    await saveToken(response.data.token);
    setUser(response.data.user);
    setLoadError(null);
    setStatus(
      response.data.consent_required ? 'perlu_consent' : 'masuk'
    );
  }, []);

  const logout = useCallback(async () => {
    try {
      await api<{ message: string }>('/api/logout', { method: 'POST' });
    } finally {
      try {
        await clearToken();
      } finally {
        setUser(null);
        setLoadError(null);
        setStatus('tamu');
      }
    }
  }, []);

  const setConsentDone = useCallback(async () => {
    const response = await api<ConsentResponse>('/api/consent', {
      method: 'POST',
      body: { consent_given: true },
    });
    setUser((currentUser) =>
      currentUser
        ? {
            ...currentUser,
            consent_given: response.data.consent_given,
            consent_at: response.data.consent_at,
            consent_required: response.data.consent_required,
          }
        : currentUser
    );
    setStatus(response.data.consent_required ? 'perlu_consent' : 'masuk');
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      loadError,
      login,
      logout,
      refresh,
      setConsentDone,
    }),
    [user, status, loadError, login, logout, refresh, setConsentDone]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return context;
}

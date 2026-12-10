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
import {
  clearProfilePhoto,
  getProfilePhoto,
  saveProfilePhoto,
} from '../storage/profilePhoto';
import { clearCompletedUnitQuizzes } from '../storage/unitQuizHistory';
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

type ProfileResponse = {
  data: AuthUser;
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
  profilePhotoUri: string | null;
  status: AuthStatus;
  loadError: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    business_name?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setConsentDone: () => Promise<void>;
  updateProfile: (name: string, businessName: string) => Promise<void>;
  updateProfilePhoto: (uri: string) => Promise<void>;
  removeProfilePhoto: () => Promise<void>;
  changePassword: (
    currentPassword: string,
    password: string,
    passwordConfirmation: string
  ) => Promise<string>;
  deleteAccount: (password: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Terjadi kendala. Silakan coba lagi.';
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profilePhotoUri, setProfilePhotoUri] = useState<string | null>(null);
  const [status, setStatus] = useState<AuthStatus>('memuat');
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const userId = user?.id;
    if (!userId) {
      return () => {
        active = false;
      };
    }
    void getProfilePhoto(userId)
      .then((uri) => {
        if (active) setProfilePhotoUri(uri);
      })
      .catch(() => {
        if (active) setProfilePhotoUri(null);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleUnauthorized = useCallback(async () => {
    await clearToken();
    setUser(null);
    setProfilePhotoUri(null);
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
    void Promise.resolve()
      .then(refresh)
      .catch(() => undefined);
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

  const register = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      password_confirmation: string;
      business_name?: string;
    }) => {
      const response = await api<LoginResponse>('/api/register', {
        method: 'POST',
        auth: false,
        body: input,
      });
      await saveToken(response.data.token);
      setUser(response.data.user);
      setLoadError(null);
      setStatus(
        response.data.consent_required ? 'perlu_consent' : 'masuk'
      );
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api<{ message: string }>('/api/logout', { method: 'POST' });
    } finally {
      try {
        await clearToken();
      } finally {
        setUser(null);
        setProfilePhotoUri(null);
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

  const updateProfile = useCallback(
    async (name: string, businessName: string) => {
      const response = await api<ProfileResponse>('/api/profile', {
        method: 'PUT',
        body: {
          name,
          business_name: businessName || undefined,
        },
      });
      setUser(response.data);
    },
    []
  );

  const updateProfilePhoto = useCallback(
    async (uri: string) => {
      if (!user?.id) return;
      const savedUri = await saveProfilePhoto(user.id, uri);
      setProfilePhotoUri(savedUri);
    },
    [user]
  );

  const removeProfilePhoto = useCallback(async () => {
    if (!user?.id) return;
    await clearProfilePhoto(user.id);
    setProfilePhotoUri(null);
  }, [user]);

  const changePassword = useCallback(
    async (
      currentPassword: string,
      password: string,
      passwordConfirmation: string
    ) => {
      const response = await api<{ message: string }>('/api/profile/password', {
        method: 'PUT',
        body: {
          current_password: currentPassword,
          password,
          password_confirmation: passwordConfirmation,
        },
      });
      return response.message;
    },
    []
  );

  const deleteAccount = useCallback(async (password: string) => {
    const currentUserId = user?.id;
    await api<{ message: string }>('/api/account', {
      method: 'DELETE',
      body: { password },
    });
    try {
      if (currentUserId) {
        await clearProfilePhoto(currentUserId).catch(() => undefined);
        await clearCompletedUnitQuizzes(currentUserId).catch(() => undefined);
      }
      await clearToken();
    } finally {
      setUser(null);
      setProfilePhotoUri(null);
      setLoadError(null);
      setStatus('tamu');
    }
  }, [user?.id]);

  const value = useMemo(
    () => ({
      user,
      profilePhotoUri: user ? profilePhotoUri : null,
      status,
      loadError,
      login,
      register,
      logout,
      refresh,
      setConsentDone,
      updateProfile,
      updateProfilePhoto,
      removeProfilePhoto,
      changePassword,
      deleteAccount,
    }),
    [
      user,
      profilePhotoUri,
      status,
      loadError,
      login,
      register,
      logout,
      refresh,
      setConsentDone,
      updateProfile,
      updateProfilePhoto,
      removeProfilePhoto,
      changePassword,
      deleteAccount,
    ]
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

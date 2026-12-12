import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Appearance } from 'react-native';
import { api, ApiError, getStoredToken, setStoredToken } from '../services/api';
import { cancelAllScheduledNotifications } from '../services/notifications';
import { getTheme, type ThemePalette } from '../theme/tokens';

export interface User {
  id: string;
  name: string;
  email: string;
  phoneWhats: string;
  role: 'ADMIN' | 'CARE_GIVER';
  tenantId: string;
  darkMode?: boolean;
  defaultIntensiveAlerts?: boolean;
  defaultAlertAdvance?: string;
  termsAcceptedAt?: string | null;
  termsVersion?: string | null;
  privacyAcceptedAt?: string | null;
  privacyVersion?: string | null;
  healthDataConsentAt?: string | null;
}

export interface Patient {
  id: string;
  name: string;
  birthDate?: string;
  tenantId: string;
}

export interface BillingStatus {
  enabled: boolean;
  plan: 'FREE' | 'FAMILY' | 'LEGACY';
  price: number;
  status: string;
  paidUntil: string | null;
  trialUntil?: string | null;
  hasSubscription: boolean;
  storageLimitBytes: number;
  storageUsedBytes: number;
}

interface RegisterData {
  name: string;
  email: string;
  phoneWhats: string;
  password: string;
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
  acceptedHealthData: boolean;
}

interface AuthContextType {
  user: User | null;
  activePatient: Patient | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  billingRestricted: boolean;
  billingStatus: BillingStatus | null;
  vaultLocked: boolean;
  theme: ThemePalette;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  recordLgpdConsent: () => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  logout: () => Promise<void>;
  setActivePatient: (patient: Patient | null) => void;
  updateUserPreferences: (prefs: {
    darkMode?: boolean;
    defaultIntensiveAlerts?: boolean;
    defaultAlertAdvance?: string;
  }) => Promise<void>;
  updateUserProfile: (data: { name: string; email: string }) => Promise<void>;
  refreshBilling: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [activePatient, setActivePatient] = useState<Patient | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [billingRestricted, setBillingRestricted] = useState(false);
  const [billingStatus, setBillingStatus] = useState<BillingStatus | null>(null);

  const systemDark = Appearance.getColorScheme() === 'dark';
  const isDark = user?.darkMode ?? systemDark;
  const theme = getTheme(isDark);

  const refreshBilling = useCallback(async () => {
    if (process.env.EXPO_PUBLIC_BILLING_ENABLED !== 'true') {
      setBillingStatus(null);
      return;
    }
    try {
      const status = await api.get('/api/billing/status');
      setBillingStatus(status);
    } catch {
      // Ignora erro silencioso de billing no bootstrap
    }
  }, []);

  const fetchPatientContext = useCallback(async () => {
    try {
      const patients = await api.get('/api/patients');
      if (patients && patients.length > 0) {
        setActivePatient(patients[0]);
      } else {
        setActivePatient(null);
      }
      setBillingRestricted(false);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'BILLING_ACCESS_SUSPENDED') {
        setBillingRestricted(true);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadSession = async () => {
      const token = await getStoredToken();
      if (!token) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const userData = await api.get('/api/auth/me');
        if (!active) return;
        setUser(userData);
        await Promise.all([fetchPatientContext(), refreshBilling()]);
      } catch {
        await setStoredToken(null);
        if (active) {
          setUser(null);
          setActivePatient(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadSession();
    return () => {
      active = false;
    };
  }, [fetchPatientContext, refreshBilling]);

  const login = async (email: string, password: string) => {
    const response = await api.post('/api/auth/login', { email, password });
    await setStoredToken(response.accessToken || response.token);
    setUser(response.user);
    await Promise.all([fetchPatientContext(), refreshBilling()]);
  };

  const register = async (data: RegisterData) => {
    const response = await api.post('/api/auth/register', data);
    await setStoredToken(response.accessToken || response.token);
    setUser(response.user);
    await Promise.all([fetchPatientContext(), refreshBilling()]);
  };

  const loginWithGoogle = async (credential: string) => {
    const response = await api.post('/api/auth/google', { credential });
    await setStoredToken(response.accessToken || response.token);
    setUser(response.user);
    await Promise.all([fetchPatientContext(), refreshBilling()]);
  };

  const logout = async () => {
    await cancelAllScheduledNotifications();
    await setStoredToken(null);
    setUser(null);
    setActivePatient(null);
    setBillingStatus(null);
    setBillingRestricted(false);
  };

  const updateUserPreferences = async (prefs: {
    darkMode?: boolean;
    defaultIntensiveAlerts?: boolean;
    defaultAlertAdvance?: string;
  }) => {
    if (!user?.id) return;
    setUser((prev) => (prev ? { ...prev, ...prefs } : null));
    try {
      const updated = await api.patch(`/api/users/${user.id}/preferences`, prefs);
      if (updated) {
        setUser((prev) => (prev ? { ...prev, ...updated } : null));
      }
    } catch (error) {
      console.error('Erro ao salvar preferências:', error);
    }
  };

  const updateUserProfile = async (data: { name: string; email: string }) => {
    if (!user?.id) return;
    const updated = await api.put(`/api/users/${user.id}`, data);
    setUser((prev) => (prev ? { ...prev, ...data, ...(updated || {}) } : null));
  };

  const vaultLocked = Boolean(
    process.env.EXPO_PUBLIC_BILLING_ENABLED === 'true' &&
      billingStatus?.enabled &&
      billingStatus?.plan === 'FREE'
  );

  const recordLgpdConsent = async () => {
    const consent = await api.post('/api/users/me/consent', {
      acceptedTerms: true,
      acceptedPrivacy: true,
      acceptedHealthData: true,
    });
    setUser((prev) =>
      prev
        ? {
            ...prev,
            termsAcceptedAt: consent?.termsAcceptedAt ?? new Date().toISOString(),
            termsVersion: consent?.termsVersion ?? null,
            privacyAcceptedAt: consent?.privacyAcceptedAt ?? new Date().toISOString(),
            privacyVersion: consent?.privacyVersion ?? null,
            healthDataConsentAt: consent?.healthDataConsentAt ?? new Date().toISOString(),
          }
        : prev
    );
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        activePatient,
        isAuthenticated: !!user,
        isLoading,
        billingRestricted,
        billingStatus,
        vaultLocked,
        theme,
        login,
        register,
        recordLgpdConsent,
        loginWithGoogle,
        logout,
        setActivePatient,
        updateUserPreferences,
        updateUserProfile,
        refreshBilling,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}

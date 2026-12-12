import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { api, ApiError } from '../services/api';
import { subscribeToPushNotifications } from '../services/push';

interface User {
  id: string;
  name: string | null;
  phoneWhats: string;
  email: string | null;
  role: string;
  defaultIntensiveAlerts?: boolean;
  defaultAlertAdvance?: string;
  syncGoogle?: boolean;
  darkMode?: boolean;
  termsAcceptedAt?: string | null;
  termsVersion?: string | null;
  privacyAcceptedAt?: string | null;
  privacyVersion?: string | null;
  healthDataConsentAt?: string | null;
}

interface Patient {
  id: string;
  name: string;
}

interface AuthContextData {
  user: User | null;
  activePatient: Patient | null;
  isAuthenticated: boolean;
  login: (email: string, password?: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  register: (data: {
    name: string;
    email: string;
    phoneWhats: string;
    password?: string;
    acceptedTerms?: boolean;
    acceptedPrivacy?: boolean;
    acceptedHealthData?: boolean;
  }) => Promise<void>;
  recordLgpdConsent: () => Promise<void>;
  logout: () => void;
  setActivePatient: (patient: Patient | null) => void;
  isLoading: boolean;
  billingRestricted: boolean;
  updateUserPreferences: (prefs: Partial<User>) => void;
}

export const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [activePatient, setActivePatient] = useState<Patient | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [billingRestricted, setBillingRestricted] = useState(false);

  useEffect(() => {
    async function loadStoredData() {
      const storedToken = localStorage.getItem('@agendaMed:token');
      const storedUser = localStorage.getItem('@agendaMed:user');

      if (storedToken && storedUser) {
        setUser(JSON.parse(storedUser));

        // Tenta carregar o primeiro paciente automaticamente
        try {
          const parsedUser = JSON.parse(storedUser);
          
          // Silently refresh user profile to catch Role (Admin) promotions
          api.get(`/api/users/${parsedUser.id}`).then((updatedUser: any) => {
            if (updatedUser && updatedUser.id) {
              const u: User = { 
                id: updatedUser.id, 
                name: updatedUser.name, 
                phoneWhats: updatedUser.phoneWhats, 
                email: updatedUser.email, 
                role: updatedUser.role,
                defaultIntensiveAlerts: updatedUser.defaultIntensiveAlerts,
                defaultAlertAdvance: updatedUser.defaultAlertAdvance,
                syncGoogle: updatedUser.syncGoogle,
                darkMode: updatedUser.darkMode,
                termsAcceptedAt: updatedUser.termsAcceptedAt ?? null,
                termsVersion: updatedUser.termsVersion ?? null,
                privacyAcceptedAt: updatedUser.privacyAcceptedAt ?? null,
                privacyVersion: updatedUser.privacyVersion ?? null,
                healthDataConsentAt: updatedUser.healthDataConsentAt ?? null,
              };
              setUser(u);
              localStorage.setItem('@agendaMed:user', JSON.stringify(u));
            }
          }).catch(console.error);

          const patients = await api.get(`/api/patients`);
          if (patients && patients.length > 0) {
            setActivePatient(patients[0]);
          } else if (window.location.pathname !== '/assinatura') {
            // Se o usuário não tem paciente, ele foi deletado do banco (ex: reset do DB)
            // Mas o token ficou salvo no navegador
            console.warn('Nenhum paciente encontrado para este usuário. Deslogando...');
            localStorage.removeItem('@agendaMed:token');
            localStorage.removeItem('@agendaMed:user');
            setUser(null);
          }
        } catch (error) {
          console.error('Falha ao carregar pacientes no AuthContext', error);
          if (error instanceof ApiError && error.code === 'BILLING_ACCESS_SUSPENDED') {
            setBillingRestricted(true);
            setIsLoading(false);
            return;
          }
          // Auto-desloga se houver erro (usuário inválido)
          localStorage.removeItem('@agendaMed:token');
          localStorage.removeItem('@agendaMed:user');
          setUser(null);
        }

        // Tenta registrar no push se o usuário estiver válido
        if (localStorage.getItem('@agendaMed:token')) {
          subscribeToPushNotifications();
        }
      }
      setIsLoading(false);
    }

    loadStoredData();

    const handleUnauthorized = () => {
      setBillingRestricted(false);
      setUser(null);
      setActivePatient(null);
    };

    const handleBillingSuspended = () => setBillingRestricted(true);
    window.addEventListener('billing:suspended', handleBillingSuspended);
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('billing:suspended', handleBillingSuspended);
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  // Sync dark mode
  useEffect(() => {
    if (user?.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [user?.darkMode]);

  const login = async (email: string, password?: string) => {
    try {
      const response = await api.post('/api/auth/login', { email, password });
      
      localStorage.setItem('@agendaMed:token', response.accessToken);
      localStorage.setItem('@agendaMed:user', JSON.stringify(response.user));
      setUser(response.user);

      // Busca o paciente assim que loga
      const patients = await api.get(`/api/patients`);
      if (patients && patients.length > 0) {
        setActivePatient(patients[0]);
      } else {
        console.warn('Nenhum paciente encontrado para o usuário no login.');
        setActivePatient(null);
      }

      subscribeToPushNotifications();
    } catch (err: any) {
      if (err instanceof ApiError && err.code === 'BILLING_ACCESS_SUSPENDED') { setBillingRestricted(true); return; }
      throw err;
    }
  };

  const loginWithGoogle = async (credential: string) => {
    try {
      const response = await api.post('/api/auth/google', { credential });
      
      localStorage.setItem('@agendaMed:token', response.accessToken);
      localStorage.setItem('@agendaMed:user', JSON.stringify(response.user));
      setUser(response.user);

      // Busca o paciente assim que loga
      const patients = await api.get(`/api/patients`);
      if (patients && patients.length > 0) {
        setActivePatient(patients[0]);
      } else {
        console.warn('Nenhum paciente encontrado para o usuário no login com Google.');
        setActivePatient(null);
      }

      subscribeToPushNotifications();
    } catch (err: any) {
      if (err instanceof ApiError && err.code === 'BILLING_ACCESS_SUSPENDED') { setBillingRestricted(true); return; }
      throw err;
    }
  };

  const register = async (data: {
    name: string;
    email: string;
    phoneWhats: string;
    password?: string;
    acceptedTerms?: boolean;
    acceptedPrivacy?: boolean;
    acceptedHealthData?: boolean;
  }) => {
    try {
      const response = await api.post('/api/auth/register', data);
      
      localStorage.setItem('@agendaMed:token', response.accessToken);
      localStorage.setItem('@agendaMed:user', JSON.stringify(response.user));
      setUser(response.user);
      
      // Como a conta acabou de ser criada, sabemos que não tem paciente
      setActivePatient(null);

      subscribeToPushNotifications();
    } catch (err: any) {
      if (err instanceof ApiError && err.code === 'BILLING_ACCESS_SUSPENDED') { setBillingRestricted(true); return; }
      throw err;
    }
  };

  const logout = () => {
    setBillingRestricted(false);
    localStorage.removeItem('@agendaMed:token');
    localStorage.removeItem('@agendaMed:user');
    setUser(null);
    setActivePatient(null);
  };

  const updateUserPreferences = (prefs: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...prefs };
      setUser(updatedUser);
      localStorage.setItem('@agendaMed:user', JSON.stringify(updatedUser));
    }
  };

  const recordLgpdConsent = async () => {
    const consent = await api.post('/api/users/me/consent', {
      acceptedTerms: true,
      acceptedPrivacy: true,
      acceptedHealthData: true,
    });
    if (user) {
      const updatedUser: User = {
        ...user,
        termsAcceptedAt: consent?.termsAcceptedAt ?? new Date().toISOString(),
        termsVersion: consent?.termsVersion ?? null,
        privacyAcceptedAt: consent?.privacyAcceptedAt ?? new Date().toISOString(),
        privacyVersion: consent?.privacyVersion ?? null,
        healthDataConsentAt: consent?.healthDataConsentAt ?? new Date().toISOString(),
      };
      setUser(updatedUser);
      localStorage.setItem('@agendaMed:user', JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider value={{ user, activePatient, isAuthenticated: !!user, login, loginWithGoogle, register, recordLgpdConsent, logout, setActivePatient, isLoading, billingRestricted, updateUserPreferences }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

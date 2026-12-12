import { BillingScreen } from './screens/BillingScreen';
import { BillingBoundary } from './components/billing/BillingBoundary';
import { useState, useEffect } from 'react';
import { SplashScreen } from './screens/SplashScreen';
import { LoginScreen } from './screens/LoginScreen';
import { PatientSetupScreen } from './screens/PatientSetupScreen';
import { InviteAcceptScreen } from './screens/InviteAcceptScreen';
import { AgendaScreen } from './screens/AgendaScreen';
import { VaultScreen } from './screens/VaultScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { AppointmentsScreen } from './screens/AppointmentsScreen';
import { AuthLayout } from './components/layout/AuthLayout';
import { LgpdConsentModal } from './components/legal/LgpdConsentModal';
import { useAuth } from './contexts/AuthContext';
import { api } from './services/api';

export default function App() {
  const { user, isAuthenticated, activePatient, isLoading, logout, billingRestricted, recordLgpdConsent } = useAuth();
  const [activeTab, setActiveTab] = useState<'agenda' | 'consultas' | 'cofre' | 'perfil'>('agenda');
  const [initialSplash, setInitialSplash] = useState(true);
  const [vaultLocked, setVaultLocked] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setInitialSplash(false);
    }, 1600);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || import.meta.env.VITE_BILLING_ENABLED !== 'true') {
      setVaultLocked(false);
      return;
    }
    let current = true;
    api.get('/api/billing/status')
      .then((status) => {
        if (current) setVaultLocked(Boolean(status?.enabled && status?.plan === 'FREE'));
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [isAuthenticated]);

  if (isLoading || initialSplash) {
    return <SplashScreen />;
  }

  // Intercepta a rota de convite antes do fluxo de autenticação normal
  if (window.location.pathname === '/convite') {
    return <InviteAcceptScreen />;
  }

  if (isAuthenticated) {
    if (user && !user.healthDataConsentAt) {
      return <LgpdConsentModal onAccept={recordLgpdConsent} onLogout={logout} />;
    }
    if (window.location.pathname === '/assinatura' || billingRestricted) return <BillingScreen />;
    if (!activePatient) {
      return <PatientSetupScreen />;
    }

    const handleChangeTab = (tab: 'agenda' | 'consultas' | 'cofre' | 'perfil') => {
      if (tab === 'cofre' && vaultLocked) {
        window.dispatchEvent(new CustomEvent('billing:required', { detail: 'Usar o cofre de documentos faz parte do plano Família.' }));
        return;
      }
      setActiveTab(tab);
    };

    let CurrentScreen = <AgendaScreen />;
    if (activeTab === 'consultas') CurrentScreen = <AppointmentsScreen />;
    if (activeTab === 'cofre' && !vaultLocked) CurrentScreen = <VaultScreen />;
    if (activeTab === 'perfil') CurrentScreen = <ProfileScreen onLogout={logout} />;

    return (
      <AuthLayout currentTab={activeTab} onChangeTab={handleChangeTab} vaultLocked={vaultLocked}>
        {CurrentScreen}
        <BillingBoundary />
      </AuthLayout>
    );
  }

  return <LoginScreen />;
}

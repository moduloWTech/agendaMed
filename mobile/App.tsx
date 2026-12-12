import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { subscribeBillingEvents } from './src/services/api';
import { SplashScreen } from './src/screens/SplashScreen';
import { OnboardingScreen, ONBOARDING_STORAGE_KEY } from './src/screens/OnboardingScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { PatientSetupScreen } from './src/screens/PatientSetupScreen';
import { AgendaScreen } from './src/screens/AgendaScreen';
import { AppointmentsScreen } from './src/screens/AppointmentsScreen';
import { VaultScreen } from './src/screens/VaultScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { FloatingPillNav, type TabKey } from './src/components/layout/FloatingPillNav';
import { FeedbackModal } from './src/components/ui/FeedbackModal';
import { LgpdConsentModal } from './src/components/ui/LgpdConsentModal';
import { requestNotificationPermissions } from './src/services/notifications';

function MainRouter() {
  const { user, isAuthenticated, activePatient, isLoading, vaultLocked, theme, recordLgpdConsent, logout } = useAuth();
  const [initialSplash, setInitialSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [openSheetImmediately, setOpenSheetImmediately] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('agenda');
  const [billingNotice, setBillingNotice] = useState<string>('');

  useEffect(() => {
    const timer = setTimeout(() => setInitialSplash(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_STORAGE_KEY)
      .then((val) => {
        if (val !== 'true') setShowOnboarding(true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return subscribeBillingEvents((detail) => {
      setBillingNotice(detail);
    });
  }, []);

  useEffect(() => {
    if (isAuthenticated && activePatient) {
      void requestNotificationPermissions();
    }
  }, [isAuthenticated, activePatient]);

  if (isLoading || initialSplash) {
    return <SplashScreen />;
  }

  if (!isAuthenticated) {
    if (showOnboarding) {
      return (
        <OnboardingScreen
          onComplete={() => {
            setOpenSheetImmediately(false);
            setShowOnboarding(false);
          }}
          onGoToLogin={() => {
            setOpenSheetImmediately(true);
            setShowOnboarding(false);
          }}
        />
      );
    }

    return (
      <AuthScreen
        initialSheetOpen={openSheetImmediately}
        onShowOnboarding={() => setShowOnboarding(true)}
      />
    );
  }

  if (user && !user.healthDataConsentAt) {
    return <LgpdConsentModal theme={theme} onAccept={recordLgpdConsent} onLogout={logout} />;
  }

  if (!activePatient) {
    return <PatientSetupScreen />;
  }

  const handleChangeTab = (tab: TabKey) => {
    if (tab === 'cofre' && vaultLocked) {
      setBillingNotice('Usar o cofre de documentos faz parte do plano Família.');
      return;
    }
    setActiveTab(tab);
  };

  return (
    <View style={[styles.appContainer, { backgroundColor: theme.canvas }]}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />

      {activeTab === 'agenda' && <AgendaScreen />}
      {activeTab === 'consultas' && <AppointmentsScreen />}
      {activeTab === 'cofre' && !vaultLocked && <VaultScreen />}
      {activeTab === 'perfil' && <ProfileScreen />}

      <FloatingPillNav
        currentTab={activeTab}
        onChangeTab={handleChangeTab}
        vaultLocked={vaultLocked}
        theme={theme}
      />

      <FeedbackModal
        visible={!!billingNotice}
        title="Recurso do Plano Família"
        message={billingNotice}
        type="info"
        onClose={() => setBillingNotice('')}
        theme={theme}
      />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <MainRouter />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
  },
});

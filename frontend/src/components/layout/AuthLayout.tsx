import React from 'react';
import { BottomNav } from './BottomNav';
import { DesktopNavbar } from './DesktopNavbar';

interface AuthLayoutProps {
  children: React.ReactNode;
  currentTab?: 'agenda' | 'consultas' | 'cofre' | 'perfil';
  onChangeTab?: (tab: 'agenda' | 'consultas' | 'cofre' | 'perfil') => void;
  vaultLocked?: boolean;
}

export function AuthLayout({ children, currentTab = 'agenda', onChangeTab, vaultLocked = false }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-[#F4F7FA] dark:bg-slate-950 flex flex-col transition-colors">
      {/* Header Superior Dedicado para Desktop/Tablet */}
      <DesktopNavbar currentTab={currentTab} onChangeTab={onChangeTab} vaultLocked={vaultLocked} />

      {/* Container Principal: max-w-md no Mobile e max-w-7xl no Desktop */}
      <main className="w-full max-w-md md:max-w-7xl mx-auto min-h-screen relative pb-28 md:pb-12 md:px-6 lg:px-8 flex-1">
        {children}
      </main>

      {/* Barra de Navegação Inferior Flutuante em Cápsula (Apenas Mobile) */}
      <div className="md:hidden">
        <BottomNav currentTab={currentTab} onChangeTab={onChangeTab} vaultLocked={vaultLocked} />
      </div>
    </div>
  );
}

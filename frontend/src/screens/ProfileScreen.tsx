import { useState, useEffect, useCallback } from 'react';
import { User, Settings, Lock, LogOut, Download, FileText, Users, UserPlus, Sparkles, Trash2 } from 'lucide-react';
import { ProfileMenuItem } from '../components/profile/ProfileMenuItem';
import { UserDataModal } from '../components/profile/UserDataModal';
import { SettingsModal } from '../components/profile/SettingsModal';
import { PrivacyModal } from '../components/profile/PrivacyModal';
import { InviteCaregiverModal } from '../components/profile/InviteCaregiverModal';
import { InstallPwaModal } from '../components/profile/InstallPwaModal';
import { CareTeamHeader } from '../components/profile/CareTeamHeader';
import { CaregiversList } from '../components/profile/CaregiversList';
import { EditPatientModal } from '../components/profile/EditPatientModal';
import { ActivePatientCard } from '../components/profile/ActivePatientCard';
import { MedicalReportModal } from '../components/reports/MedicalReportModal';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { useRealtimeSync } from '../services/supabase';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { usePwaUpdate } from '../contexts/PwaUpdateContext';
import { ConfirmCaregiverModal } from '../components/profile/ConfirmCaregiverModal';

interface ProfileScreenProps {
  onLogout?: () => void;
}

export function ProfileScreen({ onLogout }: ProfileScreenProps) {
  const { user, activePatient } = useAuth();
  const { isInstallable, isIOS, isInstalled, promptInstall } = usePwaInstall();
  const { needRefresh } = usePwaUpdate();
  const [isUserDataModalOpen, setIsUserDataModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isExportingData, setIsExportingData] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isDeleteAccountModalOpen, setIsDeleteAccountModalOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState('');

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    setDeleteAccountError('');
    try {
      await api.delete('/api/users/me');
      setIsDeleteAccountModalOpen(false);
      if (onLogout) onLogout();
    } catch (err: any) {
      setDeleteAccountError(err?.message || 'Não foi possível excluir sua conta no momento. Tente novamente.');
    } finally {
      setDeletingAccount(false);
    }
  };
  const [billingEnabled, setBillingEnabled] = useState(false);
  const [billingPlan, setBillingPlan] = useState<'FREE' | 'FAMILY' | 'LEGACY' | null>(null);
  const [trialUntil, setTrialUntil] = useState<number>(0);
  const [paidUntil, setPaidUntil] = useState<number>(0);
  const [billingPrice, setBillingPrice] = useState<number>(19.9);
  const [storageUsedBytes, setStorageUsedBytes] = useState<number>(0);
  const [storageLimitBytes, setStorageLimitBytes] = useState<number>(104857600);

  useEffect(() => {
    if (import.meta.env.VITE_BILLING_ENABLED !== 'true') return;
    let current = true;
    api
      .get('/api/billing/status')
      .then((status) => {
        if (current) {
          setBillingEnabled(status.enabled);
          setBillingPlan(status.enabled ? status.plan : null);
          setTrialUntil(Date.parse(status.trialUntil ?? ''));
          setPaidUntil(Date.parse(status.paidUntil ?? '') || 0);
          if (typeof status.price === 'number') setBillingPrice(status.price);
          if (typeof status.storageUsedBytes === 'number') setStorageUsedBytes(status.storageUsedBytes);
          if (typeof status.storageLimitBytes === 'number') setStorageLimitBytes(status.storageLimitBytes);
        }
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);

  const now = Date.now();
  const trialDays = billingPlan === 'FAMILY' && trialUntil > now && paidUntil <= now
    ? Math.ceil((trialUntil - now) / 86_400_000)
    : 0;
  const trialCountdown = trialDays === 1 ? 'Falta 1 dia' : `Faltam ${trialDays} dias`;

  const billingLink = (subtitle: string) => billingEnabled ? (
    <ProfileMenuItem
      icon={<FileText />}
      title="Plano da família"
      subtitle={subtitle}
      onClick={() => {
        window.location.href = '/assinatura';
      }}
    />
  ) : null;

  const handleOpenReport = () => {
    if (billingEnabled && billingPlan === 'FREE') {
      window.dispatchEvent(
        new CustomEvent('billing:required', { detail: 'Gerar relatórios PDF faz parte do plano Família.' })
      );
      return;
    }
    setIsReportModalOpen(true);
  };

  const handleOpenInvite = () => {
    if (billingEnabled && billingPlan === 'FREE') {
      window.dispatchEvent(
        new CustomEvent('billing:required', { detail: 'Compartilhar os cuidados faz parte do plano Família.' })
      );
      return;
    }
    setIsInviteModalOpen(true);
  };

  const [isEditPatientModalOpen, setIsEditPatientModalOpen] = useState(false);
  const [newPatientName, setNewPatientName] = useState('');
  const [isSavingPatient, setIsSavingPatient] = useState(false);

  const [caregiverActionModal, setCaregiverActionModal] = useState<{
    type: 'REMOVE' | 'TOGGLE_ROLE';
    targetId: string;
    caregiverName: string;
    currentRole?: string;
  } | null>(null);

  const displayPhone = user?.phoneWhats || 'Sem telefone';

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [caregivers, setCaregivers] = useState<any[]>([]);

  const loadCaregivers = useCallback(async () => {
    if (!activePatient) return;
    try {
      const response = await api.get(`/api/users/family/${activePatient.id}`);
      setCaregivers(response || []);
    } catch (err) {
      console.error(err);
    }
  }, [activePatient]);

  const handleConfirmAction = async () => {
    if (!caregiverActionModal) return;
    const { type, targetId, currentRole } = caregiverActionModal;

    try {
      if (type === 'REMOVE') {
        await api.delete(`/api/users/${targetId}`);
      } else if (type === 'TOGGLE_ROLE') {
        const newRole = currentRole === 'ADMIN' ? 'CARE_GIVER' : 'ADMIN';
        await api.patch(`/api/users/${targetId}/role`, { role: newRole });
      }
      loadCaregivers();
    } catch (error: any) {
      throw error;
    }
  };

  useEffect(() => {
    loadCaregivers();
  }, [loadCaregivers]);

  useRealtimeSync(['Patient', 'User'], loadCaregivers);

  const handleRenamePatient = async () => {
    if (!activePatient || !newPatientName.trim()) return;
    setIsSavingPatient(true);
    try {
      await api.put(`/api/patients/${activePatient.id}`, { name: newPatientName });
      window.location.reload();
    } catch (error) {
      console.error('Erro ao renomear', error);
      setIsSavingPatient(false);
    }
  };

  const handleExportMyData = async () => {
    if (isExportingData) return;
    setIsExportingData(true);
    try {
      const payload = await api.get('/api/users/me/export');
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'agendamed-meus-dados-lgpd.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erro ao exportar dados LGPD:', error);
    } finally {
      setIsExportingData(false);
    }
  };

  return (
    <div className="w-full">
      {/* ============================================================ */}
      {/* 📱 MODO MOBILE REDESENHADO — LEVE E AREJADO (< md)           */}
      {/* ============================================================ */}
      <div className="flex flex-col w-full min-h-screen bg-[#F4F7FA] dark:bg-slate-950 pb-28 relative md:hidden animate-in fade-in duration-300">
        <header className="w-full px-6 pt-6 pb-2">
          <p className="text-[11px] font-bold text-[#175C7A] dark:text-[#CBE6EB] uppercase tracking-widest">
            Família & Conta
          </p>
          <h1 className="text-2xl font-black text-[#04273A] dark:text-white tracking-tight">Perfil</h1>
        </header>

        <div className="w-full max-w-md mx-auto px-6 pt-3 z-10">
          <div className="bg-white dark:bg-slate-900 rounded-[28px] p-5 shadow-[0_8px_28px_rgba(4,39,58,0.045)] dark:shadow-none border border-slate-100/80 dark:border-slate-800 flex items-center gap-4 mb-6">
            <div className="w-15 h-15 rounded-2xl bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] flex items-center justify-center font-black text-xl shrink-0">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-extrabold text-[#04273A] dark:text-white truncate">
                  {user?.name || 'Cuidador'}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[#CBE6EB]/55 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB] text-[10px] font-bold uppercase tracking-wider">
                  {user?.role === 'ADMIN' ? 'Admin' : 'Cuidador'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{displayPhone}</p>
              {user?.email && (
                <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">{user.email}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1 w-full">
            <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 px-2">
              Quem estamos cuidando
            </h2>

            <ActivePatientCard
              activePatient={activePatient}
              userRole={user?.role}
              onEditClick={(name) => {
                setNewPatientName(name);
                setIsEditPatientModalOpen(true);
              }}
            />

            {activePatient && (
              <div className="my-1">
                <ProfileMenuItem
                  icon={<FileText className="text-[#04273A] dark:text-[#CBE6EB]" />}
                  title="Relatório Médico em PDF"
                  subtitle="Histórico de adesão e medicações para a consulta"
                  onClick={handleOpenReport}
                />
              </div>
            )}

            <CareTeamHeader userRole={user?.role} onAddClick={handleOpenInvite} />

            <CaregiversList
              caregivers={caregivers}
              currentUserId={user?.id}
              currentUserRole={user?.role}
              onToggleRole={(id, role, name) =>
                setCaregiverActionModal({ type: 'TOGGLE_ROLE', targetId: id, currentRole: role, caregiverName: name })
              }
              onRemoveCaregiver={(id, name) =>
                setCaregiverActionModal({ type: 'REMOVE', targetId: id, caregiverName: name })
              }
            />

            <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 mt-6 px-2">
              Conta
            </h2>

            {billingLink(trialDays > 0 ? `Bônus do plano Família · ${trialCountdown}` : 'Assinatura e recursos disponíveis')}
            <ProfileMenuItem
              icon={<User />}
              title="Meus Dados"
              subtitle="Informações pessoais e contato"
              onClick={() => setIsUserDataModalOpen(true)}
            />

            {!isInstalled && (
              <div className="mt-2">
                <ProfileMenuItem
                  icon={<Download />}
                  title="Instalar Aplicativo"
                  subtitle="Tenha acesso rápido na tela inicial"
                  onClick={() => {
                    if (isIOS || !isInstallable) {
                      setIsInstallModalOpen(true);
                    } else {
                      promptInstall();
                    }
                  }}
                />
              </div>
            )}

            <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 mt-4 px-2">
              Preferências
            </h2>

            <ProfileMenuItem
              icon={<Settings />}
              title="Configurações"
              subtitle="Notificações e aparência"
              showBadge={needRefresh}
              onClick={() => setIsSettingsModalOpen(true)}
            />
            <ProfileMenuItem
              icon={<Lock />}
              title="Privacidade"
              subtitle={
                user?.privacyVersion
                  ? `LGPD · Consentimento ${user.privacyVersion}`
                  : 'Senhas e segurança da conta'
              }
              onClick={() => setIsPrivacyModalOpen(true)}
            />
            <ProfileMenuItem
              icon={<Download />}
              title={isExportingData ? 'Exportando seus dados...' : 'Exportar Meus Dados (LGPD)'}
              subtitle="Baixar cópia completa em JSON (Art. 18)"
              onClick={() => void handleExportMyData()}
            />

            <div className="mt-6 mb-4 space-y-2">
              <ProfileMenuItem
                icon={<LogOut />}
                title="Sair da Conta"
                danger
                onClick={() => {
                  if (onLogout) onLogout();
                }}
              />
              <ProfileMenuItem
                icon={<Trash2 />}
                title="Excluir Minha Conta"
                subtitle="Remover definitivamente seus dados (LGPD)"
                danger
                onClick={() => {
                  setDeleteAccountError('');
                  setIsDeleteAccountModalOpen(true);
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 🖥️ MODO DESKTOP & TABLET DEDICADO (Visível a partir de md:)    */}
      {/* ============================================================ */}
      <div className="hidden md:flex flex-col gap-7 w-full pt-4 animate-in fade-in duration-300">
        <div className="bg-[#04273A] rounded-[32px] p-7 lg:p-9 text-white shadow-[0_20px_50px_rgba(4,39,58,0.16)] relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#CBE6EB] text-[11px] font-bold uppercase tracking-wider mb-3">
              <Users className="w-3.5 h-3.5" />
              <span>Gestão Familiar & Configurações</span>
            </div>

            <h1 className="text-2xl lg:text-3xl font-black tracking-tight text-white">
              Equipe de Cuidados & Perfil
            </h1>

            <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
              Gerencie os dados de{' '}
              <strong className="text-[#CBE6EB] font-bold">{activePatient?.name || 'seu paciente'}</strong>, convide familiares e personalize notificações e privacidade.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
            {activePatient && (
              <button
                type="button"
                onClick={handleOpenReport}
                className="flex items-center gap-2 px-5 py-3.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white font-bold text-sm rounded-full backdrop-blur-md active:scale-95 transition-all cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#CBE6EB]" />
                <span>Relatório Médico PDF</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenInvite}
              className="flex items-center gap-2 px-6 py-3.5 bg-[#CBE6EB] hover:bg-white text-[#04273A] font-extrabold text-sm rounded-full shadow-lg shadow-black/20 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
            >
              <UserPlus className="w-5 h-5" strokeWidth={2.5} />
              <span>Convidar Familiar</span>
            </button>
          </div>

          <div className="absolute -top-16 -right-16 w-80 h-80 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="bg-white dark:bg-slate-900 p-6 lg:p-7 rounded-[28px] shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none border border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Quem estamos cuidando
                </span>
              </div>

              <ActivePatientCard
                activePatient={activePatient}
                userRole={user?.role}
                onEditClick={(name) => {
                  setNewPatientName(name);
                  setIsEditPatientModalOpen(true);
                }}
              />
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 lg:p-7 rounded-[28px] shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none border border-slate-100 dark:border-slate-800">
              <CareTeamHeader userRole={user?.role} onAddClick={handleOpenInvite} />

              <div className="mt-4">
                <CaregiversList
                  caregivers={caregivers}
                  currentUserId={user?.id}
                  currentUserRole={user?.role}
                  onToggleRole={(id, role, name) =>
                    setCaregiverActionModal({ type: 'TOGGLE_ROLE', targetId: id, currentRole: role, caregiverName: name })
                  }
                  onRemoveCaregiver={(id, name) =>
                    setCaregiverActionModal({ type: 'REMOVE', targetId: id, caregiverName: name })
                  }
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-6">
            {billingEnabled && (
              <div className="bg-white dark:bg-slate-900 p-6 lg:p-7 rounded-[28px] border-2 border-[#04273A] dark:border-[#CBE6EB] shadow-[0_14px_38px_rgba(4,39,58,0.08)] dark:shadow-none space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#CBE6EB] text-[#04273A] text-[10px] font-black uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" />
                    {trialDays > 0 ? 'Plano Família em teste' : billingPlan === 'FAMILY' ? 'Plano Família Ativo' : 'Plano Gratuito'}
                  </span>
                  <span className="text-sm font-black text-[#04273A] dark:text-white">
                    {trialDays > 0 ? trialCountdown : billingPlan === 'FAMILY'
                      ? `${billingPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/mês`
                      : 'R$ 0'}
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {trialDays > 0
                    ? 'Ao fim do bônus, sua família volta ao plano Gratuito sem cobrança.'
                    : billingPlan === 'FAMILY'
                    ? 'Cuidadores convidados, histórico completo, relatórios PDF e cofre de 100 MB liberados.'
                    : 'Faça upgrade para convidar familiares, gerar relatórios em PDF e usar o cofre de documentos.'}
                </p>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#04273A] dark:text-slate-200">
                    <span>Armazenamento</span>
                    <span>
                      {(storageUsedBytes / 1024 / 1024).toFixed(1)} MB de {Math.round(storageLimitBytes / 1024 / 1024)} MB
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F4F7FA] dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#04273A] dark:bg-[#CBE6EB] transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.round((storageUsedBytes / Math.max(1, storageLimitBytes)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    window.location.href = '/assinatura';
                  }}
                  className="w-full py-3 rounded-full bg-[#04273A] dark:bg-[#CBE6EB] hover:bg-[#175C7A] dark:hover:bg-white text-white dark:text-[#04273A] font-extrabold text-xs transition-all cursor-pointer"
                >
                  {billingPlan === 'FAMILY' && trialDays === 0 ? 'Gerenciar Assinatura' : 'Conhecer Plano Família'}
                </button>
              </div>
            )}

            <div className="bg-white dark:bg-slate-900 p-6 lg:p-7 rounded-[28px] shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none border border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Minha Conta
                </span>
                <span className="px-3 py-0.5 bg-[#CBE6EB]/55 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB] rounded-full text-[10px] font-bold uppercase tracking-wider">
                  {user?.role === 'ADMIN' ? 'Administrador' : 'Cuidador'}
                </span>
              </div>

              <div className="flex items-center gap-4 mb-5">
                <div className="w-14 h-14 rounded-2xl bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] flex items-center justify-center font-black text-xl shadow-sm">
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-[#04273A] dark:text-white text-base truncate">
                    {user?.name || 'Cuidador'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{displayPhone}</p>
                  {user?.email && <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{user.email}</p>}
                </div>
              </div>

              {billingLink('Assinatura e recursos disponíveis')}
              <ProfileMenuItem
                icon={<User />}
                title="Editar Meus Dados"
                subtitle="Atualize nome e e-mail de acesso"
                onClick={() => setIsUserDataModalOpen(true)}
              />
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 lg:p-7 rounded-[28px] shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none border border-slate-100 dark:border-slate-800 flex flex-col gap-2">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                Preferências do Sistema
              </span>

              <ProfileMenuItem
                icon={<Settings />}
                title="Configurações de Alertas"
                subtitle="Avisos sonoros, antecedência e tema"
                showBadge={needRefresh}
                onClick={() => setIsSettingsModalOpen(true)}
              />

              <ProfileMenuItem
                icon={<Lock />}
                title="Privacidade & Segurança"
                subtitle="Termos LGPD e proteção criptografada"
                onClick={() => setIsPrivacyModalOpen(true)}
              />

              {!isInstalled && (
                <div className="mt-2">
                  <ProfileMenuItem
                    icon={<Download />}
                    title="Instalar Aplicativo (PWA)"
                    subtitle="Acesso offline e tela cheia"
                    onClick={() => {
                      if (isIOS || !isInstallable) {
                        setIsInstallModalOpen(true);
                      } else {
                        promptInstall();
                      }
                    }}
                  />
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <ProfileMenuItem
                  icon={<LogOut />}
                  title="Sair da Conta"
                  danger
                  onClick={() => {
                    if (onLogout) onLogout();
                  }}
                />
                <ProfileMenuItem
                  icon={<Download />}
                  title={isExportingData ? 'Exportando seus dados...' : 'Exportar Meus Dados (LGPD)'}
                  subtitle="Baixar cópia completa em JSON (Art. 18)"
                  onClick={() => void handleExportMyData()}
                />
                <ProfileMenuItem
                  icon={<Trash2 />}
                  title="Excluir Minha Conta"
                  subtitle="Remover definitivamente seus dados (LGPD)"
                  danger
                  onClick={() => {
                    setDeleteAccountError('');
                    setIsDeleteAccountModalOpen(true);
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {isUserDataModalOpen && <UserDataModal onClose={() => setIsUserDataModalOpen(false)} />}

      {isDeleteAccountModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 id="delete-account-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
                Excluir minha conta?
              </h3>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
              Esta ação é permanente (LGPD). Seus dados pessoais e credenciais de acesso serão removidos
              definitivamente e você será desconectado.
            </p>

            {deleteAccountError && (
              <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {deleteAccountError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setIsDeleteAccountModalOpen(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => void handleConfirmDeleteAccount()}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 transition-colors"
              >
                {deletingAccount ? 'Excluindo...' : 'Excluir conta'}
              </button>
            </div>
          </div>
        </div>
      )}
      {isSettingsModalOpen && <SettingsModal onClose={() => setIsSettingsModalOpen(false)} />}
      {isPrivacyModalOpen && (
        <PrivacyModal
          onClose={() => setIsPrivacyModalOpen(false)}
          onRequestDeleteAccount={() => {
            setDeleteAccountError('');
            setIsDeleteAccountModalOpen(true);
          }}
        />
      )}

      {isInviteModalOpen && (
        <InviteCaregiverModal
          onClose={() => setIsInviteModalOpen(false)}
          onSuccess={() => {
            setIsInviteModalOpen(false);
            loadCaregivers();
          }}
        />
      )}

      {isInstallModalOpen && <InstallPwaModal onClose={() => setIsInstallModalOpen(false)} />}

      {isEditPatientModalOpen && (
        <EditPatientModal
          onClose={() => setIsEditPatientModalOpen(false)}
          newPatientName={newPatientName}
          setNewPatientName={setNewPatientName}
          isSavingPatient={isSavingPatient}
          onSave={handleRenamePatient}
        />
      )}

      {isReportModalOpen && activePatient && (
        <MedicalReportModal
          patientId={activePatient.id}
          patientName={activePatient.name}
          onClose={() => setIsReportModalOpen(false)}
        />
      )}

      {caregiverActionModal && (
        <ConfirmCaregiverModal
          type={caregiverActionModal.type}
          caregiverName={caregiverActionModal.caregiverName}
          currentRole={caregiverActionModal.currentRole}
          onClose={() => setCaregiverActionModal(null)}
          onConfirm={handleConfirmAction}
        />
      )}
    </div>
  );
}

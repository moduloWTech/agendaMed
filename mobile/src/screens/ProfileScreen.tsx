import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  ActivityIndicator,
  AppState,
  Switch,
  Share,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  User,
  Users,
  Sun,
  Moon,
  LogOut,
  Sparkles,
  ArrowUpRight,
  FileText,
  Settings,
  Lock,
  UserPlus,
  Pencil,
  ShieldCheck,
  Trash2,
  Share2,
  Check,
  X,
  Bell,
} from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { api, ApiError } from '../services/api';
import {
  getNotificationPermissionStatus,
  requestNotificationPermissions,
  scheduleTestNotification,
} from '../services/notifications';
import { LegalLinks } from '../components/ui/LegalLinks';
import { generateAndShareMedicalReportPdf } from '../services/medicalReportPdf';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';
import { FeedbackModal } from '../components/ui/FeedbackModal';

const ADVANCE_OPTIONS = ['1h', '2h', '6h', '12h', '24h'];
const REPORT_PERIOD_OPTIONS = [7, 15, 30, 60];

function extractDirectInviteUrl(rawLink: string): string {
  try {
    const parsed = new URL(rawLink);
    if (parsed.hostname.includes('wa.me') || parsed.hostname.includes('whatsapp.com')) {
      const textParam = parsed.searchParams.get('text') || '';
      const match = textParam.match(/https?:\/\/[^\s]+/);
      if (match?.[0]) {
        return match[0];
      }
    }
  } catch {
    // Mantém o link original se não for uma URL parseável
  }
  return rawLink;
}

export function ProfileScreen() {
  const {
    user,
    activePatient,
    setActivePatient,
    billingStatus,
    refreshBilling,
    logout,
    updateUserPreferences,
    updateUserProfile,
    theme,
  } = useAuth();

  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const modalBottomPadding = keyboardHeight > 0 ? 18 : Math.max(insets.bottom + 24, 34);

  const isAdmin = user?.role === 'ADMIN';
  const isFreePlan = Boolean(billingStatus?.enabled && billingStatus?.plan === 'FREE');
  const now = Date.now();
  const trialUntil = Date.parse(billingStatus?.trialUntil ?? '');
  const paidUntil = Date.parse(billingStatus?.paidUntil ?? '') || 0;
  const trialDays = billingStatus?.plan === 'FAMILY' && trialUntil > now && paidUntil <= now
    ? Math.ceil((trialUntil - now) / 86_400_000)
    : 0;
  const trialCountdown = trialDays === 1 ? 'Falta 1 dia' : `Faltam ${trialDays} dias`;
  const trialExpired = isFreePlan && trialUntil <= now;
  const planName = billingStatus?.plan === 'FAMILY' ? 'Plano Família' : 'Plano Gratuito';

  const [caregivers, setCaregivers] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'info' | 'success' | 'warning' | 'error';
    onConfirm?: () => void;
    confirmText?: string;
  }>({ visible: false, title: '', message: '', type: 'info' });

  // Edit Patient Modal
  const [editPatientOpen, setEditPatientOpen] = useState(false);
  const [patientNameInput, setPatientNameInput] = useState('');
  const [savingPatient, setSavingPatient] = useState(false);

  // Invite Caregiver Modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteLink, setInviteLink] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState('');

  // My Data Modal
  const [userDataOpen, setUserDataOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [savingUser, setSavingUser] = useState(false);
  const [userError, setUserError] = useState('');

  // Settings Modal
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [intensiveAlerts, setIntensiveAlerts] = useState(user?.defaultIntensiveAlerts ?? true);
  const [alertAdvance, setAlertAdvance] = useState(user?.defaultAlertAdvance ?? '24h');
  const [savingSettings, setSavingSettings] = useState(false);
  const [notifStatus, setNotifStatus] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');
  const [testingNotif, setTestingNotif] = useState(false);

  // Privacy & Plan Modals
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [exportingData, setExportingData] = useState(false);

  const handleExportMyData = async () => {
    if (exportingData) return;
    setExportingData(true);
    try {
      const payload = await api.get('/api/users/me/export');
      await Share.share({
        title: 'AgendaMed — Meus Dados (LGPD)',
        message: JSON.stringify(payload, null, 2),
      });
    } catch (err: any) {
      setFeedback({
        visible: true,
        type: 'error',
        title: 'Erro ao exportar dados',
        message: err?.message || 'Não foi possível exportar seus dados agora.',
      });
    } finally {
      setExportingData(false);
    }
  };

  // Medical Report PDF Modal
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportDays, setReportDays] = useState<number>(30);
  const [generatingReport, setGeneratingReport] = useState(false);

  const loadCaregivers = useCallback(async () => {
    if (!activePatient) return;
    try {
      const res = await api.get(`/api/users/family/${activePatient.id}`);
      setCaregivers(res || []);
    } catch {
      // Silencioso
    }
  }, [activePatient]);

  useEffect(() => {
    void loadCaregivers();
  }, [loadCaregivers]);

  useEffect(() => {
    void refreshBilling();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshBilling();
    });
    return () => subscription.remove();
  }, [refreshBilling]);

  const formatPhone = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 11);
    if (raw.length <= 2) return raw;
    if (raw.length <= 6) return `(${raw.slice(0, 2)}) ${raw.slice(2)}`;
    if (raw.length <= 10) return `(${raw.slice(0, 2)}) ${raw.slice(2, 6)}-${raw.slice(6)}`;
    return `(${raw.slice(0, 2)}) ${raw.slice(2, 7)}-${raw.slice(7, 11)}`;
  };

  const handleOpenReport = () => {
    if (isFreePlan) {
      setFeedback({
        visible: true,
        title: 'Recurso do Plano Família',
        message: 'Gerar relatórios médicos em PDF faz parte do Plano Família.',
        type: 'info',
      });
      return;
    }
    setReportModalOpen(true);
  };

  const handleGenerateReport = async () => {
    if (!activePatient) return;
    setGeneratingReport(true);
    try {
      await generateAndShareMedicalReportPdf({
        patientId: activePatient.id,
        patientName: activePatient.name,
        periodDays: reportDays,
      });
      setReportModalOpen(false);
    } catch (err: any) {
      if (err instanceof ApiError && err.code === 'PLAN_REQUIRED') {
        setReportModalOpen(false);
        return;
      }
      setFeedback({
        visible: true,
        title: 'Erro ao gerar relatório',
        message: err?.message || 'Não foi possível gerar o PDF no momento. Tente novamente.',
        type: 'error',
      });
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleOpenInvite = () => {
    if (isFreePlan) {
      setFeedback({
        visible: true,
        title: 'Recurso do Plano Família',
        message: 'Convidar familiares e cuidadores faz parte do Plano Família.',
        type: 'info',
      });
      return;
    }
    setInviteName('');
    setInvitePhone('');
    setInviteLink('');
    setInviteError('');
    setInviteOpen(true);
  };

  const handleSendInvite = async () => {
    if (!activePatient) return;
    const digits = invitePhone.replace(/\D/g, '');
    if (inviteName.trim().length < 2) {
      setInviteError('Informe o nome completo do familiar ou cuidador.');
      return;
    }
    if (digits.length < 10) {
      setInviteError('Informe um WhatsApp válido com DDD (mínimo 10 dígitos).');
      return;
    }
    setInviting(true);
    setInviteError('');
    try {
      const data = await api.post('/api/users/invite', {
        phoneWhats: digits,
        name: inviteName.trim(),
        patientId: activePatient.id,
        patientName: activePatient.name,
      });
      if (data?.inviteLink) {
        setInviteLink(extractDirectInviteUrl(data.inviteLink));
      } else {
        setInviteError('Não foi possível gerar o link de convite.');
      }
    } catch (err: any) {
      if (err instanceof ApiError && err.code === 'PLAN_REQUIRED') {
        setInviteOpen(false);
        return;
      }
      setInviteError(err?.message || 'Erro ao gerar convite.');
    } finally {
      setInviting(false);
    }
  };

  const handleShareInvite = async () => {
    if (!inviteLink) return;
    await Share.share({
      message: `Olá ${inviteName}! Estou te convidando para acompanhar os cuidados de ${activePatient?.name || 'nossa família'} no AgendaMed: ${inviteLink}`,
    });
  };

  const handleSavePatientName = async () => {
    if (!activePatient || !patientNameInput.trim()) return;
    setSavingPatient(true);
    try {
      const updated = await api.put(`/api/patients/${activePatient.id}`, {
        name: patientNameInput.trim(),
      });
      setActivePatient({ ...activePatient, name: updated?.name || patientNameInput.trim() });
      setEditPatientOpen(false);
    } catch (err: any) {
      setFeedback({
        visible: true,
        title: 'Erro ao atualizar',
        message: err?.message || 'Não foi possível renomear o paciente.',
        type: 'error',
      });
    } finally {
      setSavingPatient(false);
    }
  };

  const handleSaveUserData = async () => {
    if (!editName.trim() || !editEmail.trim()) {
      setUserError('Nome e e-mail são obrigatórios.');
      return;
    }
    setSavingUser(true);
    setUserError('');
    try {
      await updateUserProfile({ name: editName.trim(), email: editEmail.trim() });
      setUserDataOpen(false);
      setFeedback({
        visible: true,
        title: 'Dados atualizados',
        message: 'Suas informações pessoais foram salvas com sucesso.',
        type: 'success',
      });
    } catch (err: any) {
      setUserError(err?.message || 'Não foi possível atualizar seus dados.');
    } finally {
      setSavingUser(false);
    }
  };

  useEffect(() => {
    if (settingsOpen) {
      void getNotificationPermissionStatus().then(setNotifStatus);
    }
  }, [settingsOpen]);

  const handleTestNotification = async () => {
    setTestingNotif(true);
    try {
      const ok = await scheduleTestNotification();
      const status = await getNotificationPermissionStatus();
      setNotifStatus(status);
      if (ok) {
        setFeedback({
          visible: true,
          title: 'Notificação agendada',
          message: 'Você receberá um lembrete de teste neste aparelho em instantes.',
          type: 'success',
        });
      } else {
        setFeedback({
          visible: true,
          title: 'Permissão necessária',
          message: 'Ative as notificações do AgendaMed nas configurações do aparelho para receber lembretes de doses e consultas.',
          type: 'warning',
        });
      }
    } finally {
      setTestingNotif(false);
    }
  };

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermissions();
    const status = await getNotificationPermissionStatus();
    setNotifStatus(status);
    if (!granted) {
      setFeedback({
        visible: true,
        title: 'Notificações bloqueadas',
        message: 'Abra as configurações do sistema no aparelho para liberar as notificações do AgendaMed.',
        type: 'warning',
      });
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      await updateUserPreferences({
        defaultIntensiveAlerts: intensiveAlerts,
        defaultAlertAdvance: alertAdvance,
      });
      setSettingsOpen(false);
    } finally {
      setSavingSettings(false);
    }
  };

  const confirmDeleteAccount = () => {
    setFeedback({
      visible: true,
      title: 'Excluir minha conta?',
      message:
        'Esta ação é permanente (LGPD). Seus dados pessoais e credenciais de acesso serão removidos definitivamente e você será desconectado deste aparelho.',
      type: 'warning',
      confirmText: 'Excluir conta',
      onConfirm: async () => {
        setFeedback((prev) => ({ ...prev, visible: false }));
        setDeletingAccount(true);
        try {
          await api.delete('/api/users/me');
          await logout();
        } catch (err: any) {
          setFeedback({
            visible: true,
            title: 'Erro ao excluir conta',
            message: err?.message || 'Não foi possível excluir sua conta no momento. Tente novamente.',
            type: 'error',
          });
        } finally {
          setDeletingAccount(false);
        }
      },
    });
  };

  const confirmRemoveCaregiver = (cg: any) => {
    setFeedback({
      visible: true,
      title: 'Remover da equipe?',
      message: `Tem certeza que deseja remover ${cg.name} do acompanhamento de ${activePatient?.name}?`,
      type: 'warning',
      confirmText: 'Remover',
      onConfirm: async () => {
        setFeedback((prev) => ({ ...prev, visible: false }));
        try {
          await api.delete(`/api/users/${cg.id}`);
          await loadCaregivers();
        } catch (err: any) {
          setFeedback({
            visible: true,
            title: 'Erro ao remover',
            message: err?.message || 'Não foi possível remover este membro.',
            type: 'error',
          });
        }
      },
    });
  };

  const confirmToggleRole = (cg: any) => {
    const nextRole = cg.role === 'ADMIN' ? 'CARE_GIVER' : 'ADMIN';
    setFeedback({
      visible: true,
      title: 'Alterar permissão?',
      message: `Deseja alterar o cargo de ${cg.name} para ${nextRole === 'ADMIN' ? 'Administrador' : 'Cuidador'}?`,
      type: 'info',
      confirmText: 'Confirmar',
      onConfirm: async () => {
        setFeedback((prev) => ({ ...prev, visible: false }));
        try {
          await api.patch(`/api/users/${cg.id}/role`, { role: nextRole });
          await loadCaregivers();
        } catch (err: any) {
          setFeedback({
            visible: true,
            title: 'Erro ao alterar cargo',
            message: err?.message || 'Não foi possível alterar a permissão.',
            type: 'error',
          });
        }
      },
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.canvas }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={[styles.kicker, { color: theme.accent }]}>FAMÍLIA & CONTA</Text>
          <Text style={[styles.title, { color: theme.text }]}>Perfil</Text>
        </View>

        {/* Card do Usuário */}
        <View style={[styles.userCard, { backgroundColor: theme.surface }]}>
          <View style={[styles.avatar, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}>
            <Text style={[styles.avatarText, { color: theme.isDark ? '#04273A' : '#FFFFFF' }]}>
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={[styles.userName, { color: theme.text }]} numberOfLines={1}>
                {user?.name || 'Cuidador'}
              </Text>
              <View style={[styles.roleBadge, { backgroundColor: theme.surfaceAlt }]}>
                <Text style={[styles.roleText, { color: theme.text }]}>
                  {isAdmin ? 'ADMIN' : 'CUIDADOR'}
                </Text>
              </View>
            </View>
            <Text style={[styles.userMeta, { color: theme.textMuted }]}>
              {user?.phoneWhats || 'Sem telefone'}
            </Text>
            {!!user?.email && (
              <Text style={[styles.userMeta, { color: theme.textSubtle }]} numberOfLines={1}>
                {user.email}
              </Text>
            )}
          </View>
        </View>

        {/* Paciente Ativo */}
        <Text style={[styles.sectionLabel, { color: theme.textSubtle }]}>QUEM ESTAMOS CUIDANDO</Text>
        <TouchableOpacity
          activeOpacity={isAdmin ? 0.75 : 1}
          onPress={() => {
            if (!isAdmin || !activePatient) return;
            setPatientNameInput(activePatient.name);
            setEditPatientOpen(true);
          }}
          style={[styles.menuItem, { backgroundColor: theme.surface }]}
        >
          <View style={styles.menuLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceAlt }]}>
              <User size={18} color={theme.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.menuTitle, { color: theme.text }]}>
                {activePatient?.name || 'Nenhum paciente'}
              </Text>
              <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                {isAdmin ? 'Toque para editar o nome do paciente' : 'Paciente ativo da família'}
              </Text>
            </View>
          </View>
          {isAdmin && (
            <View style={[styles.arrowCircle, { backgroundColor: theme.canvas }]}>
              <Pencil size={14} color={theme.textMuted} />
            </View>
          )}
        </TouchableOpacity>

        {/* Relatório Médico em PDF */}
        {activePatient && (
          <TouchableOpacity
            style={[styles.menuItem, { backgroundColor: theme.surface }]}
            onPress={handleOpenReport}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceAlt }]}>
                <FileText size={18} color={theme.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.menuTitle, { color: theme.text }]}>Relatório Médico em PDF</Text>
                <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                  Histórico de adesão e medicações para a consulta
                </Text>
              </View>
            </View>
            <View style={[styles.arrowCircle, { backgroundColor: theme.canvas }]}>
              <ArrowUpRight size={15} color={theme.textMuted} />
            </View>
          </TouchableOpacity>
        )}

        {/* Plano da Família */}
        {billingStatus?.enabled && (
          <>
            <Text style={[styles.sectionLabel, { color: theme.textSubtle }]}>ASSINATURA</Text>
            <TouchableOpacity
              style={[styles.menuItem, { backgroundColor: theme.surface }]}
              onPress={() => {
                setPlanOpen(true);
                void refreshBilling();
              }}
            >
              <View style={styles.menuLeft}>
                <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceAlt }]}>
                  <Sparkles size={18} color={theme.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuTitle, { color: theme.text }]}>
                    {trialDays > 0 ? 'Plano Família em teste' : billingStatus.plan === 'FAMILY' ? 'Plano Família Ativo' : planName}
                  </Text>
                  <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                    {trialDays > 0 ? trialCountdown : trialExpired ? 'Bônus encerrado • Ver detalhes' : (
                      <>{(billingStatus.storageUsedBytes / 1024 / 1024).toFixed(1)} MB de{' '}
                        {Math.round(billingStatus.storageLimitBytes / 1024 / 1024)} MB usados • Ver detalhes</>
                    )}
                  </Text>
                </View>
              </View>
              <View style={[styles.arrowCircle, { backgroundColor: theme.canvas }]}>
                <ArrowUpRight size={15} color={theme.textMuted} />
              </View>
            </TouchableOpacity>
          </>
        )}

        {/* Equipe de Cuidados */}
        <View style={styles.teamHeaderRow}>
          <Text style={[styles.sectionLabel, { color: theme.textSubtle, marginBottom: 0 }]}>
            EQUIPE DE CUIDADOS ({caregivers.length})
          </Text>
          {isAdmin && (
            <TouchableOpacity
              style={[styles.inviteChip, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
              onPress={handleOpenInvite}
            >
              <UserPlus size={13} color={theme.isDark ? '#04273A' : '#FFFFFF'} />
              <Text style={[styles.inviteChipText, { color: theme.isDark ? '#04273A' : '#FFFFFF' }]}>
                Convidar
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {caregivers.map((cg) => {
          const isSelf = cg.id === user?.id;
          return (
            <View key={cg.id} style={[styles.menuItem, { backgroundColor: theme.surface }]}>
              <View style={styles.menuLeft}>
                <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceAlt }]}>
                  <Users size={18} color={theme.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuTitle, { color: theme.text }]}>
                    {cg.name} {isSelf ? '(Você)' : ''}
                  </Text>
                  <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                    {cg.role === 'ADMIN' ? 'Administrador' : 'Cuidador'} • {cg.phoneWhats}
                  </Text>
                </View>
              </View>

              {isAdmin && !isSelf && (
                <View style={styles.teamActions}>
                  <TouchableOpacity
                    style={[styles.miniBtn, { backgroundColor: theme.surfaceAlt }]}
                    onPress={() => confirmToggleRole(cg)}
                    accessibilityLabel="Alterar cargo"
                  >
                    <ShieldCheck size={15} color={theme.accent} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.miniBtn, { backgroundColor: 'rgba(225, 29, 72, 0.12)' }]}
                    onPress={() => confirmRemoveCaregiver(cg)}
                    accessibilityLabel="Remover cuidador"
                  >
                    <Trash2 size={15} color={theme.alert} />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })}

        {/* Conta */}
        <Text style={[styles.sectionLabel, { color: theme.textSubtle }]}>CONTA</Text>
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: theme.surface }]}
          onPress={() => {
            setEditName(user?.name || '');
            setEditEmail(user?.email || '');
            setUserError('');
            setUserDataOpen(true);
          }}
        >
          <View style={styles.menuLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceAlt }]}>
              <User size={18} color={theme.text} />
            </View>
            <View>
              <Text style={[styles.menuTitle, { color: theme.text }]}>Meus Dados</Text>
              <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                Atualizar nome e e-mail de acesso
              </Text>
            </View>
          </View>
          <View style={[styles.arrowCircle, { backgroundColor: theme.canvas }]}>
            <ArrowUpRight size={15} color={theme.textMuted} />
          </View>
        </TouchableOpacity>

        {/* Preferências */}
        <Text style={[styles.sectionLabel, { color: theme.textSubtle }]}>PREFERÊNCIAS</Text>

        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: theme.surface }]}
          onPress={() => void updateUserPreferences({ darkMode: !theme.isDark })}
        >
          <View style={styles.menuLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceAlt }]}>
              {theme.isDark ? <Sun size={18} color="#FBBF24" /> : <Moon size={18} color={theme.text} />}
            </View>
            <View>
              <Text style={[styles.menuTitle, { color: theme.text }]}>
                {theme.isDark ? 'Modo Escuro Ativo' : 'Modo Claro Ativo'}
              </Text>
              <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                Toque para alternar aparência
              </Text>
            </View>
          </View>
          <View style={[styles.arrowCircle, { backgroundColor: theme.canvas }]}>
            <ArrowUpRight size={15} color={theme.textMuted} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: theme.surface }]}
          onPress={() => {
            setIntensiveAlerts(user?.defaultIntensiveAlerts ?? true);
            setAlertAdvance(user?.defaultAlertAdvance ?? '24h');
            setSettingsOpen(true);
          }}
        >
          <View style={styles.menuLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceAlt }]}>
              <Settings size={18} color={theme.text} />
            </View>
            <View>
              <Text style={[styles.menuTitle, { color: theme.text }]}>Configurações de Alertas</Text>
              <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                Antecedência ({user?.defaultAlertAdvance || '24h'}) e avisos intensivos
              </Text>
            </View>
          </View>
          <View style={[styles.arrowCircle, { backgroundColor: theme.canvas }]}>
            <ArrowUpRight size={15} color={theme.textMuted} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: theme.surface }]}
          onPress={() => setPrivacyOpen(true)}
        >
          <View style={styles.menuLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceAlt }]}>
              <Lock size={18} color={theme.text} />
            </View>
            <View>
              <Text style={[styles.menuTitle, { color: theme.text }]}>Privacidade & Segurança</Text>
              <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                Proteção LGPD e criptografia de dados
              </Text>
            </View>
          </View>
          <View style={[styles.arrowCircle, { backgroundColor: theme.canvas }]}>
            <ArrowUpRight size={15} color={theme.textMuted} />
          </View>
        </TouchableOpacity>

        {/* Exportar Meus Dados (LGPD Art. 18, V) */}
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: theme.surface, marginTop: 10 }]}
          disabled={exportingData}
          onPress={() => void handleExportMyData()}
        >
          <View style={styles.menuLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: 'rgba(19, 94, 112, 0.12)' }]}>
              {exportingData ? (
                <ActivityIndicator size="small" color="#135E70" />
              ) : (
                <ShieldCheck size={18} color="#135E70" />
              )}
            </View>
            <View>
              <Text style={[styles.menuTitle, { color: theme.text }]}>
                {exportingData ? 'Exportando seus dados...' : 'Exportar Meus Dados (LGPD)'}
              </Text>
              <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                {user?.privacyVersion
                  ? `Cópia em JSON · Consentimento ${user.privacyVersion}`
                  : 'Baixar ou compartilhar cópia completa (Art. 18)'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Sair da Conta */}
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: theme.surface, marginTop: 10 }]}
          onPress={() => void logout()}
        >
          <View style={styles.menuLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: 'rgba(225, 29, 72, 0.12)' }]}>
              <LogOut size={18} color={theme.alert} />
            </View>
            <Text style={[styles.menuTitle, { color: theme.alert }]}>Sair da Conta</Text>
          </View>
        </TouchableOpacity>

        {/* Excluir Minha Conta (LGPD) */}
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: theme.surface }]}
          disabled={deletingAccount}
          onPress={confirmDeleteAccount}
        >
          <View style={styles.menuLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: 'rgba(225, 29, 72, 0.12)' }]}>
              {deletingAccount ? (
                <ActivityIndicator size="small" color={theme.alert} />
              ) : (
                <Trash2 size={18} color={theme.alert} />
              )}
            </View>
            <View>
              <Text style={[styles.menuTitle, { color: theme.alert }]}>Excluir Minha Conta</Text>
              <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                Remover definitivamente seus dados (LGPD)
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal Relatório Médico em PDF */}
      <Modal
        visible={reportModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setReportModalOpen(false)}
      >
        <View style={[styles.modalBackdrop, { paddingBottom: keyboardHeight }]}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.surface,
                paddingBottom: modalBottomPadding,
                maxHeight: keyboardHeight > 0 ? '82%' : '90%',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Relatório Médico em PDF</Text>
              <TouchableOpacity onPress={() => setReportModalOpen(false)}>
                <X size={22} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 19, marginBottom: 14 }}>
              Gere o relatório clínico de adesão de{' '}
              <Text style={{ color: theme.text, fontWeight: '700' }}>{activePatient?.name}</Text> para salvar no
              aparelho ou enviar diretamente no WhatsApp do médico.
            </Text>

            <Text style={[styles.sectionLabel, { color: theme.textSubtle, marginTop: 2 }]}>
              PERÍODO DO RELATÓRIO
            </Text>
            <View style={styles.advanceRow}>
              {REPORT_PERIOD_OPTIONS.map((days) => {
                const selected = reportDays === days;
                return (
                  <TouchableOpacity
                    key={days}
                    onPress={() => setReportDays(days)}
                    style={[
                      styles.advanceChip,
                      {
                        backgroundColor: selected
                          ? theme.isDark
                            ? '#CBE6EB'
                            : '#04273A'
                          : theme.canvas,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color: selected ? (theme.isDark ? '#04273A' : '#FFFFFF') : theme.textMuted,
                      }}
                    >
                      {days}d
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
              disabled={generatingReport}
              onPress={() => void handleGenerateReport()}
            >
              {generatingReport ? (
                <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
              ) : (
                <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                  Gerar e Compartilhar PDF
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Editar Paciente */}
      <Modal visible={editPatientOpen} transparent animationType="slide" onRequestClose={() => setEditPatientOpen(false)}>
        <View style={[styles.modalBackdrop, { paddingBottom: keyboardHeight }]}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.surface,
                paddingBottom: modalBottomPadding,
                maxHeight: keyboardHeight > 0 ? '82%' : '90%',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Editar Paciente</Text>
              <TouchableOpacity onPress={() => setEditPatientOpen(false)}>
                <X size={22} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
              placeholder="Nome do paciente"
              placeholderTextColor={theme.textSubtle}
              value={patientNameInput}
              onChangeText={setPatientNameInput}
            />
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
              disabled={savingPatient || !patientNameInput.trim()}
              onPress={() => void handleSavePatientName()}
            >
              {savingPatient ? (
                <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
              ) : (
                <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                  Salvar Nome
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Convidar Familiar */}
      <Modal visible={inviteOpen} transparent animationType="slide" onRequestClose={() => setInviteOpen(false)}>
        <View style={[styles.modalBackdrop, { paddingBottom: keyboardHeight }]}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.surface,
                paddingBottom: modalBottomPadding,
                maxHeight: keyboardHeight > 0 ? '82%' : '90%',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Convidar Familiar</Text>
              <TouchableOpacity onPress={() => setInviteOpen(false)}>
                <X size={22} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            {!inviteLink ? (
              <>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                  placeholder="Nome completo do cuidador"
                  placeholderTextColor={theme.textSubtle}
                  value={inviteName}
                  onChangeText={setInviteName}
                />
                <TextInput
                  style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                  placeholder="WhatsApp com DDD: (11) 99999-9999"
                  placeholderTextColor={theme.textSubtle}
                  keyboardType="phone-pad"
                  maxLength={15}
                  value={formatPhone(invitePhone)}
                  onChangeText={(v) => setInvitePhone(v.replace(/\D/g, '').slice(0, 11))}
                />
                {!!inviteError && (
                  <View style={styles.errorBox}>
                    <Text style={[styles.errorText, { color: theme.alert }]}>{inviteError}</Text>
                  </View>
                )}
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
                  disabled={inviting}
                  onPress={() => void handleSendInvite()}
                >
                  {inviting ? (
                    <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
                  ) : (
                    <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                      Gerar Link de Convite
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <View style={{ gap: 12 }}>
                <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 19 }}>
                  Convite gerado para <Text style={{ fontWeight: '800', color: theme.text }}>{inviteName}</Text>! Envie o link pelo WhatsApp ou outro aplicativo:
                </Text>
                <View style={[styles.linkBox, { backgroundColor: theme.canvas }]}>
                  <Text style={{ color: theme.accent, fontSize: 12 }} selectable>
                    {inviteLink}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A', flexDirection: 'row', gap: 8 }]}
                  onPress={() => void handleShareInvite()}
                >
                  <Share2 size={16} color={theme.isDark ? '#04273A' : '#FFFFFF'} />
                  <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                    Compartilhar Convite
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Modal Meus Dados */}
      <Modal visible={userDataOpen} transparent animationType="slide" onRequestClose={() => setUserDataOpen(false)}>
        <View style={[styles.modalBackdrop, { paddingBottom: keyboardHeight }]}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.surface,
                paddingBottom: modalBottomPadding,
                maxHeight: keyboardHeight > 0 ? '82%' : '90%',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Meus Dados</Text>
              <TouchableOpacity onPress={() => setUserDataOpen(false)}>
                <X size={22} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
              placeholder="Seu nome"
              placeholderTextColor={theme.textSubtle}
              value={editName}
              onChangeText={setEditName}
            />
            <TextInput
              style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
              placeholder="Seu e-mail"
              placeholderTextColor={theme.textSubtle}
              autoCapitalize="none"
              keyboardType="email-address"
              value={editEmail}
              onChangeText={setEditEmail}
            />
            {!!userError && (
              <View style={styles.errorBox}>
                <Text style={[styles.errorText, { color: theme.alert }]}>{userError}</Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
              disabled={savingUser}
              onPress={() => void handleSaveUserData()}
            >
              {savingUser ? (
                <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
              ) : (
                <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                  Salvar Alterações
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Configurações de Alertas */}
      <Modal visible={settingsOpen} transparent animationType="slide" onRequestClose={() => setSettingsOpen(false)}>
        <View style={[styles.modalBackdrop, { paddingBottom: keyboardHeight }]}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.surface,
                paddingBottom: modalBottomPadding,
                maxHeight: keyboardHeight > 0 ? '82%' : '90%',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Configurações de Alertas</Text>
              <TouchableOpacity onPress={() => setSettingsOpen(false)}>
                <X size={22} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontWeight: '700', fontSize: 14 }}>
                  Alertas Intensivos
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 2 }}>
                  Lembretes reforçados para consultas e horários críticos
                </Text>
              </View>
              <Switch value={intensiveAlerts} onValueChange={setIntensiveAlerts} />
            </View>

            <Text style={[styles.sectionLabel, { color: theme.textSubtle, marginTop: 4 }]}>
              ANTECEDÊNCIA PADRÃO DAS CONSULTAS
            </Text>
            <View style={styles.advanceRow}>
              {ADVANCE_OPTIONS.map((opt) => {
                const selected = alertAdvance === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => setAlertAdvance(opt)}
                    style={[
                      styles.advanceChip,
                      {
                        backgroundColor: selected
                          ? theme.isDark
                            ? '#CBE6EB'
                            : '#04273A'
                          : theme.canvas,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color: selected ? (theme.isDark ? '#04273A' : '#FFFFFF') : theme.textMuted,
                      }}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View
              style={{
                borderRadius: 16,
                padding: 12,
                backgroundColor: theme.canvas,
                marginBottom: 14,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Bell size={18} color={notifStatus === 'granted' ? '#10B981' : theme.textMuted} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
                  Notificações no aparelho
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 11, marginTop: 1 }}>
                  {notifStatus === 'granted'
                    ? 'Ativas para doses e consultas'
                    : 'Permissão pendente ou bloqueada'}
                </Text>
              </View>
              {notifStatus === 'granted' ? (
                <TouchableOpacity
                  onPress={() => void handleTestNotification()}
                  disabled={testingNotif}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: 10,
                    backgroundColor: theme.surface,
                  }}
                >
                  <Text style={{ color: theme.text, fontWeight: '700', fontSize: 12 }}>
                    {testingNotif ? 'Enviando...' : 'Testar'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={() => void handleEnableNotifications()}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: 10,
                    backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A',
                  }}
                >
                  <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '700', fontSize: 12 }}>
                    Ativar
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
              disabled={savingSettings}
              onPress={() => void handleSaveSettings()}
            >
              {savingSettings ? (
                <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
              ) : (
                <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                  Salvar Preferências
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Plano da Família */}
      <Modal visible={planOpen} transparent animationType="slide" onRequestClose={() => setPlanOpen(false)}>
        <View style={[styles.modalBackdrop, { paddingBottom: keyboardHeight }]}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.surface,
                paddingBottom: modalBottomPadding,
                maxHeight: keyboardHeight > 0 ? '82%' : '90%',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {trialDays > 0 ? 'Plano Família em teste' : planName}
              </Text>
              <TouchableOpacity onPress={() => setPlanOpen(false)}>
                <X size={22} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            {trialDays > 0 && (
              <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 20 }}>
                {trialCountdown}. Ao fim do bônus, sua família volta ao plano Gratuito sem cobrança.
              </Text>
            )}
            {trialExpired && (
              <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 20 }}>
                Seu bônus terminou e sua família voltou ao plano Gratuito sem cobrança.
                {isAdmin && ' Para assinar o plano Família, abra a versão web do AgendaMed no navegador e entre com a mesma conta.'}
              </Text>
            )}
            <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 20 }}>
              {billingStatus?.plan === 'FAMILY'
                ? 'Sua família tem acesso completo a cuidadores ilimitados, histórico completo, relatórios em PDF e 100 MB no cofre de documentos.'
                : 'No plano Gratuito você gerencia 1 paciente, medicamentos, lembretes, histórico de 7 dias e consultas. O Plano Família (R$ 19,90/mês) libera equipe convidada, PDFs e Cofre de Documentos.'}
            </Text>

            <View style={{ gap: 8, marginTop: 4 }}>
              {[
                '1 paciente e equipe familiar convidada',
                'Histórico completo de doses',
                'Relatórios clínicos em PDF',
                'Cofre de documentos com 100 MB',
              ].map((b) => (
                <View key={b} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Check size={16} color={theme.success} />
                  <Text style={{ color: theme.text, fontSize: 13, fontWeight: '600' }}>{b}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A', marginTop: 8 }]}
              onPress={() => setPlanOpen(false)}
            >
              <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                Entendi
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Privacidade & LGPD */}
      <Modal visible={privacyOpen} transparent animationType="slide" onRequestClose={() => setPrivacyOpen(false)}>
        <View style={[styles.modalBackdrop, { paddingBottom: keyboardHeight }]}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.surface,
                paddingBottom: modalBottomPadding,
                maxHeight: keyboardHeight > 0 ? '82%' : '90%',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Privacidade & LGPD</Text>
              <TouchableOpacity onPress={() => setPrivacyOpen(false)}>
                <X size={22} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 20 }}>
              Os dados de saúde do paciente são protegidos por criptografia em trânsito (HTTPS) e isolamento multi-tenant no banco de dados. Apenas cuidadores convidados pelo administrador têm acesso às informações da família.
            </Text>
            {privacyOpen && <LegalLinks theme={theme} inModal />}
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A', marginTop: 8 }]}
              onPress={() => setPrivacyOpen(false)}
            >
              <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                Fechar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <FeedbackModal
        visible={feedback.visible}
        title={feedback.title}
        message={feedback.message}
        type={feedback.type}
        confirmText={feedback.confirmText}
        onConfirm={feedback.onConfirm}
        onClose={() => setFeedback((prev) => ({ ...prev, visible: false }))}
        theme={theme}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 140 },
  header: { paddingTop: 10, marginBottom: 16 },
  kicker: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  title: { fontSize: 26, fontWeight: '900', marginTop: 2 },
  userCard: {
    borderRadius: 28,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '900' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  userName: { fontSize: 17, fontWeight: '800' },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  roleText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  userMeta: { fontSize: 12, marginTop: 2 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 10,
    paddingLeft: 4,
  },
  teamHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  inviteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  inviteChipText: { fontSize: 11, fontWeight: '800' },
  menuItem: {
    borderRadius: 22,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTitle: { fontSize: 14, fontWeight: '700' },
  menuSub: { fontSize: 11, marginTop: 2 },
  arrowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  teamActions: { flexDirection: 'row', gap: 6 },
  miniBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: { fontSize: 20, fontWeight: '900' },
  modalInput: {
    height: 50,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  errorBox: {
    backgroundColor: 'rgba(225, 29, 72, 0.1)',
    borderRadius: 14,
    padding: 12,
  },
  errorText: {
    color: '#E11D48',
    fontSize: 12,
    fontWeight: '600',
  },
  linkBox: {
    borderRadius: 14,
    padding: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  advanceRow: {
    flexDirection: 'row',
    gap: 8,
  },
  advanceChip: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

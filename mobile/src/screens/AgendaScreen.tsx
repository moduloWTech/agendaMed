import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import {
  Plus,
  Sun,
  Moon,
  Check,
  ChevronLeft,
  ChevronRight,
  CalendarX2,
  Camera,
  Image as ImageIcon,
  Trash2,
  X,
} from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { api, API_URL } from '../services/api';
import { syncMedicationReminders } from '../services/notifications';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';
import { FeedbackModal } from '../components/ui/FeedbackModal';

interface Medication {
  id: string;
  name: string;
  dosage: string;
  instructions?: string;
  frequency: string;
  startDate: string;
  startTime: string;
  times: string[];
  active: boolean;
  photoUrl?: string | null;
}

type MedFrequency = 'daily' | 'sos' | '4h' | '6h' | '8h' | '12h' | 'weekly' | 'monthly' | 'single' | 'manual';

const FREQUENCY_OPTIONS: { id: MedFrequency; label: string }[] = [
  { id: 'daily', label: 'Diário' },
  { id: 'sos', label: 'Se necessário (SOS)' },
  { id: '4h', label: '4 em 4h' },
  { id: '6h', label: '6 em 6h' },
  { id: '8h', label: '8 em 8h' },
  { id: '12h', label: '12 em 12h' },
  { id: 'weekly', label: 'Semanal' },
  { id: 'monthly', label: 'Mensal' },
  { id: 'single', label: 'Dose única' },
  { id: 'manual', label: 'Manual' },
];

const FREQUENCY_LABELS: Record<string, string> = {
  daily: 'Diário',
  sos: 'Se necessário (SOS)',
  '4h': 'De 4 em 4 horas',
  '6h': 'De 6 em 6 horas',
  '8h': 'De 8 em 8 horas',
  '12h': 'De 12 em 12 horas',
  weekly: 'Semanal',
  monthly: 'Mensal',
  single: 'Dose única',
  manual: 'Horários manuais',
};

function formatTimeInput(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 4);
  if (d.length <= 2) return d;
  return `${d.slice(0, 2)}:${d.slice(2, 4)}`;
}

export function AgendaScreen() {
  const { user, activePatient, theme, updateUserPreferences } = useAuth();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const modalBottomPadding = keyboardHeight > 0 ? 18 : Math.max(insets.bottom + 24, 34);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [medications, setMedications] = useState<Medication[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false);

  // Add / Edit Medication Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medication | null>(null);
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medTime, setMedTime] = useState('08:00');
  const [manualTimes, setManualTimes] = useState<string[]>(['08:00', '20:00']);
  const [medFreq, setMedFreq] = useState<MedFrequency>('daily');
  const [medInstructions, setMedInstructions] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<{ uri: string; name: string; type: string } | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [errorModal, setErrorModal] = useState('');

  const firstName = user?.name?.split(' ')[0] || 'Cuidador';

  const formatDateStr = (d: Date) => {
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60 * 1000);
    return local.toISOString().split('T')[0];
  };

  const selectedDateStr = formatDateStr(selectedDate);

  const fetchMedications = useCallback(async () => {
    if (!activePatient) return;
    try {
      const [medsData, histData] = await Promise.all([
        api.get(`/api/patients/${activePatient.id}/medications`),
        api.get(`/api/patients/${activePatient.id}/medications/history?date=${selectedDateStr}`),
      ]);
      setMedications(medsData || []);
      void syncMedicationReminders(medsData || [], activePatient.name);
      const done = new Set<string>();
      (histData || []).forEach((h: any) => {
        done.add(`${h.medicationId}-${h.date}-${h.time}`);
      });
      setCompletedIds(done);
    } catch (err) {
      console.error('Falha ao carregar agenda:', err);
    }
  }, [activePatient, selectedDateStr]);

  useEffect(() => {
    void fetchMedications();
  }, [fetchMedications]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchMedications();
    setRefreshing(false);
  };

  const openCreateModal = () => {
    setEditingMed(null);
    setMedName('');
    setMedDosage('');
    setMedTime('08:00');
    setManualTimes(['08:00', '20:00']);
    setMedFreq('daily');
    setMedInstructions('');
    setPhotoUri(null);
    setPhotoFile(null);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (med: Medication) => {
    setEditingMed(med);
    setMedName(med.name);
    setMedDosage(med.dosage);
    const freq = (FREQUENCY_OPTIONS.some((o) => o.id === med.frequency) ? med.frequency : 'daily') as MedFrequency;
    setMedFreq(freq);
    setMedTime(med.startTime && med.startTime !== '--:--' ? med.startTime : '08:00');
    setManualTimes(med.times?.length ? med.times : ['08:00', '20:00']);
    setMedInstructions(med.instructions || '');
    setPhotoUri(med.photoUrl ? (med.photoUrl.startsWith('http') ? med.photoUrl : `${API_URL}${med.photoUrl}`) : null);
    setPhotoFile(null);
    setFormError('');
    setIsModalOpen(true);
  };

  const pickImage = async (fromCamera: boolean) => {
    try {
      const permission = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setFormError('Permissão negada para acessar câmera/galeria.');
        return;
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        const filename = asset.fileName || `med_${Date.now()}.jpg`;
        setPhotoUri(asset.uri);
        setPhotoFile({
          uri: asset.uri,
          name: filename,
          type: asset.mimeType || 'image/jpeg',
        });
      }
    } catch {
      setFormError('Não foi possível selecionar a imagem.');
    }
  };

  const days = useMemo(() => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const total = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const list = [];

    for (let i = 1; i <= total; i++) {
      const date = new Date(year, month, i);
      const dayName = date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').toUpperCase();
      list.push({
        date,
        dayNumber: i.toString().padStart(2, '0'),
        dayName: dayName.slice(0, 3),
        isToday:
          date.getDate() === today.getDate() &&
          date.getMonth() === today.getMonth() &&
          date.getFullYear() === today.getFullYear(),
        isSelected: date.getDate() === selectedDate.getDate(),
      });
    }
    return list;
  }, [selectedDate]);

  const schedule = useMemo(() => {
    const items: {
      uniqueId: string;
      med: Medication;
      time: string;
      completed: boolean;
    }[] = [];

    medications.forEach((med) => {
      const [y, m, d] = med.startDate.split('T')[0].split('-').map(Number);
      const start = new Date(y, m - 1, d);
      start.setHours(0, 0, 0, 0);
      const target = new Date(selectedDate);
      target.setHours(0, 0, 0, 0);

      if (med.active && target.getTime() >= start.getTime()) {
        let times: string[] = [];
        if (med.frequency === 'sos') {
          times = ['--:--'];
        } else if (med.frequency === 'manual' && med.times?.length) {
          times = med.times;
        } else if (
          med.frequency === 'daily' ||
          med.frequency === 'single' ||
          med.frequency === 'weekly' ||
          med.frequency === 'monthly'
        ) {
          times = [med.startTime];
        } else if (['12h', '8h', '6h', '4h'].includes(med.frequency)) {
          const interval = parseInt(med.frequency.replace('h', ''), 10);
          const [sh, sm] = med.startTime.split(':').map(Number);
          let cur = sh;
          while (cur < 24) {
            times.push(`${cur.toString().padStart(2, '0')}:${sm.toString().padStart(2, '0')}`);
            cur += interval;
          }
        } else {
          times = med.times?.length ? med.times : [med.startTime];
        }

        times.forEach((time) => {
          const uniqueId = `${med.id}-${selectedDateStr}-${time}`;
          items.push({
            uniqueId,
            med,
            time,
            completed: completedIds.has(uniqueId),
          });
        });
      }
    });

    return items.sort((a, b) => {
      if (a.time === '--:--') return 1;
      if (b.time === '--:--') return -1;
      return a.time.localeCompare(b.time);
    });
  }, [medications, selectedDate, selectedDateStr, completedIds]);

  const handleToggleCheck = async (medId: string, time: string, uniqueId: string) => {
    if (!activePatient) return;
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(uniqueId)) next.delete(uniqueId);
      else next.add(uniqueId);
      return next;
    });

    try {
      await api.post('/api/medications/history/toggle', {
        medicationId: medId,
        patientId: activePatient.id,
        date: selectedDateStr,
        time,
      });
    } catch {
      setCompletedIds((prev) => {
        const next = new Set(prev);
        if (next.has(uniqueId)) next.delete(uniqueId);
        else next.add(uniqueId);
        return next;
      });
    }
  };

  const handleSaveMed = async () => {
    if (!activePatient || !medName.trim()) return;
    setFormError('');

    const isSos = medFreq === 'sos';
    const isManual = medFreq === 'manual';
    const validManualTimes = manualTimes.map((t) => t.trim()).filter((t) => /^\d{2}:\d{2}$/.test(t));

    if (!isSos && !isManual && !/^\d{2}:\d{2}$/.test(medTime.trim())) {
      setFormError('Informe um horário válido no formato HH:MM (ex: 08:00).');
      return;
    }

    if (isManual && validManualTimes.length === 0) {
      setFormError('Adicione pelo menos um horário válido (HH:MM).');
      return;
    }

    const startTimePayload = isSos ? '--:--' : isManual ? validManualTimes[0] : medTime.trim();
    const timesPayload = isSos ? [] : isManual ? validManualTimes : [medTime.trim()];
    const instructionsPayload =
      medInstructions.trim() || (isSos ? 'Tomar somente se necessário' : 'Uso conforme prescrição');

    setSaving(true);
    try {
      let uploadedPhotoUrl = editingMed?.photoUrl ?? null;

      if (photoFile) {
        const formData = new FormData();
        formData.append('file', {
          uri: photoFile.uri,
          name: photoFile.name,
          type: photoFile.type,
        } as any);
        const uploadRes = await api.upload('/api/upload?purpose=photo', formData);
        if (uploadRes?.fileUrl) {
          uploadedPhotoUrl = uploadRes.fileUrl;
        }
      }

      const rawDatePart = editingMed ? editingMed.startDate.split('T')[0] : selectedDateStr;
      const startDateIso = `${rawDatePart}T12:00:00.000Z`;

      const payload = {
        patientId: activePatient.id,
        name: medName.trim(),
        dosage: medDosage.trim() || '1 dose',
        frequency: medFreq,
        startDate: startDateIso,
        startTime: startTimePayload,
        times: timesPayload,
        instructions: instructionsPayload,
        photoUrl: uploadedPhotoUrl,
      };

      if (editingMed) {
        await api.put(`/api/medications/${editingMed.id}`, payload);
      } else {
        await api.post('/api/medications', payload);
      }

      setIsModalOpen(false);
      await fetchMedications();
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível salvar o medicamento.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMed = async () => {
    if (!editingMed) return;
    setConfirmDeleteOpen(false);
    setSaving(true);
    try {
      await api.delete(`/api/medications/${editingMed.id}`);
      setIsModalOpen(false);
      await fetchMedications();
    } catch (err: any) {
      setErrorModal(err?.message || 'Não foi possível excluir o medicamento.');
    } finally {
      setSaving(false);
    }
  };

  const monthLabel = selectedDate.toLocaleDateString('pt-BR', { month: 'long' });
  const capitalizedMonth = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.canvas }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Airy Top Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={[styles.avatar, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}>
              <Text style={[styles.avatarText, { color: theme.isDark ? '#04273A' : '#FFFFFF' }]}>
                {firstName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={[styles.hello, { color: theme.text }]}>Olá, {firstName}</Text>
              <Text style={[styles.caringFor, { color: theme.textMuted }]}>
                Cuidando de{' '}
                <Text style={{ color: theme.accent, fontWeight: '700' }}>
                  {activePatient?.name || 'sua família'}
                </Text>
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.squareBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() => void updateUserPreferences({ darkMode: !theme.isDark })}
              accessibilityLabel="Alternar tema"
            >
              {theme.isDark ? <Sun size={18} color="#FBBF24" /> : <Moon size={18} color={theme.text} />}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.squareBtn, { backgroundColor: theme.secondary, borderColor: 'transparent' }]}
              onPress={openCreateModal}
              accessibilityLabel="Novo medicamento"
            >
              <Plus size={20} color={theme.isDark ? '#FFFFFF' : '#04273A'} strokeWidth={2.6} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Month Selector + Day Pills */}
        <View style={styles.monthHeader}>
          <View>
            <Text style={[styles.selectLabel, { color: theme.textSubtle }]}>SELECIONE O DIA</Text>
            <Text style={[styles.monthTitle, { color: theme.text }]}>
              {capitalizedMonth}{' '}
              <Text style={{ color: theme.textSubtle, fontWeight: '700' }}>
                {selectedDate.getFullYear()}
              </Text>
            </Text>
          </View>
          <View style={styles.monthArrows}>
            <TouchableOpacity
              style={[styles.arrowBtn, { backgroundColor: theme.surface }]}
              onPress={() => {
                const d = new Date(selectedDate);
                d.setMonth(d.getMonth() - 1);
                setSelectedDate(d);
              }}
            >
              <ChevronLeft size={16} color={theme.text} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.arrowBtn, { backgroundColor: theme.surface }]}
              onPress={() => {
                const d = new Date(selectedDate);
                d.setMonth(d.getMonth() + 1);
                setSelectedDate(d);
              }}
            >
              <ChevronRight size={16} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayStrip}>
          {days.map((d, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={() => setSelectedDate(d.date)}
              style={[
                styles.dayPill,
                {
                  backgroundColor: d.isSelected
                    ? theme.isDark
                      ? '#CBE6EB'
                      : '#04273A'
                    : d.isToday
                      ? theme.surfaceAlt
                      : theme.surface,
                },
              ]}
            >
              <Text
                style={[
                  styles.dayName,
                  {
                    color: d.isSelected
                      ? theme.isDark
                        ? '#04273A'
                        : '#CBE6EB'
                      : theme.textSubtle,
                  },
                ]}
              >
                {d.dayName}
              </Text>
              <Text
                style={[
                  styles.dayNumber,
                  {
                    color: d.isSelected
                      ? theme.isDark
                        ? '#04273A'
                        : '#FFFFFF'
                      : theme.text,
                  },
                ]}
              >
                {d.dayNumber}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Medications List */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Medicamentos de Hoje</Text>

        {schedule.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface }]}>
            <View style={[styles.emptyIcon, { backgroundColor: theme.surfaceAlt }]}>
              <CalendarX2 size={28} color={theme.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Dia Livre</Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              Nenhum medicamento agendado para esta data.
            </Text>
          </View>
        ) : (
          <View style={styles.medList}>
            {schedule.map((item) => {
              const thumbUrl = item.med.photoUrl
                ? item.med.photoUrl.startsWith('http')
                  ? item.med.photoUrl
                  : `${API_URL}${item.med.photoUrl}`
                : null;

              return (
                <View key={item.uniqueId} style={styles.medRow}>
                  <View
                    style={[
                      styles.timeBadge,
                      {
                        backgroundColor: item.completed
                          ? theme.success
                          : theme.isDark
                            ? theme.surfaceAlt
                            : '#E3F2F5',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.timeText,
                        { color: item.completed ? '#FFFFFF' : theme.text },
                      ]}
                    >
                      {item.med.frequency === 'sos' ? 'SOS' : item.time}
                    </Text>
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => openEditModal(item.med)}
                    style={[
                      styles.medCard,
                      {
                        backgroundColor: theme.surface,
                        opacity: item.completed ? 0.65 : 1,
                      },
                    ]}
                  >
                    {thumbUrl && (
                      <Image source={{ uri: thumbUrl }} style={styles.medThumb} resizeMode="cover" />
                    )}

                    <View style={styles.medInfo}>
                      <Text
                        style={[
                          styles.medName,
                          { color: theme.text },
                          item.completed && styles.medDoneText,
                        ]}
                      >
                        {item.med.name}
                      </Text>
                      <Text style={[styles.medSub, { color: theme.textMuted }]}>
                        {item.med.dosage} • {FREQUENCY_LABELS[item.med.frequency] || item.med.frequency}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => void handleToggleCheck(item.med.id, item.time, item.uniqueId)}
                      style={[
                        styles.checkCircle,
                        {
                          backgroundColor: item.completed
                            ? '#CBE6EB'
                            : theme.isDark
                              ? '#CBE6EB'
                              : '#04273A',
                        },
                      ]}
                      accessibilityLabel="Confirmar dose"
                    >
                      <Check
                        size={18}
                        color={item.completed ? '#04273A' : theme.isDark ? '#04273A' : '#FFFFFF'}
                        strokeWidth={2.8}
                      />
                    </TouchableOpacity>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal Novo / Editar Medicamento */}
      <Modal visible={isModalOpen} transparent animationType="slide" onRequestClose={() => setIsModalOpen(false)}>
        <KeyboardAvoidingView
          style={[styles.modalBackdrop, { paddingBottom: Platform.OS === 'android' ? keyboardHeight : 0 }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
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
                {editingMed ? 'Editar Medicamento' : 'Novo Medicamento'}
              </Text>
              <View style={styles.modalHeaderRight}>
                {editingMed && (
                  <TouchableOpacity
                    onPress={() => setConfirmDeleteOpen(true)}
                    style={[styles.deleteBtn, { backgroundColor: 'rgba(225, 29, 72, 0.12)' }]}
                    accessibilityLabel="Excluir medicamento"
                  >
                    <Trash2 size={18} color={theme.alert} />
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setIsModalOpen(false)}>
                  <X size={22} color={theme.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScroll}
            >
              {/* Foto do Medicamento */}
              <View style={styles.photoRow}>
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={styles.photoPreview} resizeMode="cover" />
                ) : (
                  <View style={[styles.photoPlaceholder, { backgroundColor: theme.canvas }]}>
                    <Camera size={22} color={theme.textSubtle} />
                  </View>
                )}
                <View style={styles.photoBtns}>
                  <TouchableOpacity
                    style={[styles.photoBtn, { backgroundColor: theme.canvas }]}
                    onPress={() => void pickImage(true)}
                  >
                    <Camera size={15} color={theme.text} />
                    <Text style={[styles.photoBtnText, { color: theme.text }]}>Câmera</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.photoBtn, { backgroundColor: theme.canvas }]}
                    onPress={() => void pickImage(false)}
                  >
                    <ImageIcon size={15} color={theme.text} />
                    <Text style={[styles.photoBtnText, { color: theme.text }]}>Galeria</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                placeholder="Nome do remédio (ex: Loratadina)"
                placeholderTextColor={theme.textSubtle}
                value={medName}
                onChangeText={setMedName}
              />
              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                placeholder="Dosagem (ex: 10mg)"
                placeholderTextColor={theme.textSubtle}
                value={medDosage}
                onChangeText={setMedDosage}
              />

              <Text style={[styles.fieldHint, { color: theme.textSubtle }]}>
                FREQUÊNCIA (ARRASTE PARA O LADO)
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.freqCarousel}
              >
                {FREQUENCY_OPTIONS.map((f) => {
                  const selected = medFreq === f.id;
                  return (
                    <TouchableOpacity
                      key={f.id}
                      onPress={() => {
                        setMedFreq(f.id);
                        setFormError('');
                      }}
                      style={[
                        styles.freqChip,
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
                          fontWeight: '700',
                          color: selected ? (theme.isDark ? '#04273A' : '#FFFFFF') : theme.textMuted,
                        }}
                      >
                        {f.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {medFreq === 'sos' ? (
                <View style={[styles.sosNotice, { backgroundColor: theme.surfaceAlt }]}>
                  <Text style={[styles.sosNoticeText, { color: theme.text }]}>
                    Sem horário fixo: este medicamento ficará disponível na agenda para registrar sempre que for necessário.
                  </Text>
                </View>
              ) : medFreq === 'manual' ? (
                <View style={styles.manualList}>
                  {manualTimes.map((t, idx) => (
                    <View key={idx} style={styles.manualRow}>
                      <TextInput
                        style={[styles.modalInput, { flex: 1, backgroundColor: theme.canvas, color: theme.text }]}
                        placeholder="HH:MM"
                        placeholderTextColor={theme.textSubtle}
                        keyboardType="number-pad"
                        maxLength={5}
                        value={t}
                        onChangeText={(v) => {
                          const next = [...manualTimes];
                          next[idx] = formatTimeInput(v);
                          setManualTimes(next);
                        }}
                      />
                      {manualTimes.length > 1 && (
                        <TouchableOpacity
                          style={[styles.removeTimeBtn, { backgroundColor: theme.canvas }]}
                          onPress={() => setManualTimes((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          <X size={16} color={theme.alert} />
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                  <TouchableOpacity
                    style={[styles.addTimeBtn, { borderColor: theme.border }]}
                    onPress={() => setManualTimes((prev) => [...prev, '12:00'])}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.accent }}>
                      + Adicionar outro horário
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TextInput
                  style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                  placeholder="Horário inicial (ex: 08:00)"
                  placeholderTextColor={theme.textSubtle}
                  keyboardType="number-pad"
                  maxLength={5}
                  value={medTime}
                  onChangeText={(v) => setMedTime(formatTimeInput(v))}
                />
              )}

              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                placeholder="Recomendações (opcional)"
                placeholderTextColor={theme.textSubtle}
                value={medInstructions}
                onChangeText={setMedInstructions}
              />

              {!!formError && (
                <View style={styles.errorBox}>
                  <Text style={[styles.errorText, { color: theme.alert }]}>{formError}</Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
                disabled={saving || !medName.trim()}
                onPress={() => void handleSaveMed()}
              >
                {saving ? (
                  <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
                ) : (
                  <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                    {editingMed ? 'Salvar Alterações' : 'Salvar Medicamento'}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <FeedbackModal
        visible={confirmDeleteOpen}
        title="Excluir medicamento?"
        message={`Tem certeza que deseja excluir "${editingMed?.name}"? Essa ação remove o lembrete da agenda.`}
        type="warning"
        confirmText="Excluir"
        onConfirm={() => void handleDeleteMed()}
        onClose={() => setConfirmDeleteOpen(false)}
        theme={theme}
      />

      <FeedbackModal
        visible={!!errorModal}
        title="Não foi possível concluir"
        message={errorModal}
        type="error"
        onClose={() => setErrorModal('')}
        theme={theme}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 140 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    marginBottom: 20,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '900' },
  hello: { fontSize: 18, fontWeight: '800' },
  caringFor: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: 8 },
  squareBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  selectLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  monthTitle: { fontSize: 22, fontWeight: '900', marginTop: 2 },
  monthArrows: { flexDirection: 'row', gap: 8 },
  arrowBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayStrip: { gap: 10, paddingBottom: 6, marginBottom: 20 },
  dayPill: {
    width: 58,
    height: 76,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  dayName: { fontSize: 10, fontWeight: '800' },
  dayNumber: { fontSize: 18, fontWeight: '900' },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 14 },
  emptyCard: {
    borderRadius: 28,
    padding: 32,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginBottom: 4 },
  emptySub: { fontSize: 13, textAlign: 'center' },
  medList: { gap: 12 },
  medRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  timeBadge: {
    width: 56,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeText: { fontSize: 13, fontWeight: '800' },
  medCard: {
    flex: 1,
    borderRadius: 24,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  medThumb: {
    width: 44,
    height: 44,
    borderRadius: 14,
  },
  medInfo: { flex: 1 },
  medName: { fontSize: 16, fontWeight: '800' },
  medDoneText: { textDecorationLine: 'line-through' },
  medSub: { fontSize: 12, fontWeight: '500', marginTop: 3 },
  checkCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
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
    maxHeight: '88%',
  },
  modalScroll: {
    gap: 12,
    paddingBottom: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 20, fontWeight: '900' },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  photoPreview: {
    width: 60,
    height: 60,
    borderRadius: 18,
  },
  photoPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoBtns: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
  },
  photoBtn: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  photoBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalInput: {
    height: 50,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  fieldHint: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 2,
  },
  freqCarousel: { gap: 8, paddingVertical: 2 },
  freqChip: {
    paddingHorizontal: 16,
    height: 40,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sosNotice: {
    borderRadius: 16,
    padding: 14,
  },
  sosNoticeText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },
  manualList: { gap: 8 },
  manualRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  removeTimeBtn: {
    width: 46,
    height: 50,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addTimeBtn: {
    height: 44,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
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
  saveBtn: {
    height: 52,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
});

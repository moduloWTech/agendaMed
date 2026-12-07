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
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Stethoscope, Clock, ArrowUpRight, X, Calendar, Trash2, MapPin } from 'lucide-react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { syncAppointmentReminders } from '../services/notifications';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';
import { FeedbackModal } from '../components/ui/FeedbackModal';

interface Appointment {
  id: string;
  specialty: string;
  doctorName?: string;
  date: string;
  time: string;
  location?: string;
  notes?: string;
  alertEnabled?: boolean;
  alertHoursBefore?: number;
  intensiveAlerts: boolean;
}

function formatDateBR(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

function isoToBR(isoDate?: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('T')[0].split('-');
  if (parts.length !== 3) return '';
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function parseBRDateToISO(brDate: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(brDate.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900) return null;
  const dt = new Date(year, month - 1, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatTimeInput(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 4);
  if (d.length <= 2) return d;
  return `${d.slice(0, 2)}:${d.slice(2, 4)}`;
}

export function AppointmentsScreen() {
  const { user, activePatient, theme } = useAuth();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const modalBottomPadding = keyboardHeight > 0 ? 18 : Math.max(insets.bottom + 24, 34);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApt, setEditingApt] = useState<Appointment | null>(null);
  const [specialty, setSpecialty] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [timeStr, setTimeStr] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [intensiveAlerts, setIntensiveAlerts] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const fetchAppointments = useCallback(async () => {
    if (!activePatient) return;
    try {
      setLoading(true);
      const data = await api.get(`/api/patients/${activePatient.id}/appointments`);
      setAppointments(data || []);
      void syncAppointmentReminders(data || [], {
        defaultAlertAdvance: user?.defaultAlertAdvance,
        defaultIntensiveAlerts: user?.defaultIntensiveAlerts,
        patientName: activePatient.name,
      });
    } catch (err) {
      console.error('Erro ao buscar consultas:', err);
    } finally {
      setLoading(false);
    }
  }, [activePatient, user?.defaultAlertAdvance, user?.defaultIntensiveAlerts]);

  useEffect(() => {
    void fetchAppointments();
  }, [fetchAppointments]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAppointments();
    setRefreshing(false);
  };

  const openCreateModal = () => {
    setEditingApt(null);
    setSpecialty('');
    setDoctorName('');
    setDateStr('');
    setTimeStr('');
    setLocation('');
    setNotes('');
    setIntensiveAlerts(false);
    setFormError('');
    setShowDatePicker(false);
    setIsModalOpen(true);
  };

  const openEditModal = (apt: Appointment) => {
    setEditingApt(apt);
    setSpecialty(apt.specialty);
    setDoctorName(apt.doctorName || '');
    setDateStr(isoToBR(apt.date));
    setTimeStr(apt.time || '');
    setLocation(apt.location || '');
    setNotes(apt.notes || '');
    setIntensiveAlerts(Boolean(apt.intensiveAlerts));
    setFormError('');
    setShowDatePicker(false);
    setIsModalOpen(true);
  };

  const handleDateChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selected) {
      const dd = String(selected.getDate()).padStart(2, '0');
      const mm = String(selected.getMonth() + 1).padStart(2, '0');
      const yyyy = selected.getFullYear();
      setDateStr(`${dd}/${mm}/${yyyy}`);
    }
  };

  const handleSave = async () => {
    if (!activePatient || !specialty.trim()) return;
    setFormError('');

    const isoDate = parseBRDateToISO(dateStr);
    if (!isoDate) {
      setFormError('Informe uma data válida no formato DD/MM/AAAA.');
      return;
    }

    if (!/^\d{2}:\d{2}$/.test(timeStr.trim())) {
      setFormError('Informe um horário válido no formato HH:MM (ex: 09:30).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        patientId: activePatient.id,
        specialty: specialty.trim(),
        doctorName: doctorName.trim() || undefined,
        date: isoDate,
        time: timeStr.trim(),
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
        alertEnabled: true,
        alertHoursBefore: 2,
        intensiveAlerts,
      };

      if (editingApt) {
        await api.put(`/api/appointments/${editingApt.id}`, payload);
      } else {
        await api.post('/api/appointments', payload);
      }

      setIsModalOpen(false);
      await fetchAppointments();
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível salvar a consulta.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingApt) return;
    setConfirmDeleteOpen(false);
    setSaving(true);
    try {
      await api.delete(`/api/appointments/${editingApt.id}`);
      setIsModalOpen(false);
      await fetchAppointments();
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível excluir a consulta.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.canvas }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <View>
            <Text style={[styles.kicker, { color: theme.accent }]}>AGENDA MÉDICA</Text>
            <Text style={[styles.title, { color: theme.text }]}>Consultas</Text>
          </View>
          <TouchableOpacity
            style={[styles.newBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
            onPress={openCreateModal}
          >
            <Plus size={16} color={theme.isDark ? '#04273A' : '#FFFFFF'} strokeWidth={2.6} />
            <Text style={[styles.newBtnText, { color: theme.isDark ? '#04273A' : '#FFFFFF' }]}>
              Nova
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.subRow}>
          <Text style={[styles.subLabel, { color: theme.textSubtle }]}>PRÓXIMOS AGENDAMENTOS</Text>
          <Text style={[styles.countText, { color: theme.accent }]}>
            {appointments.length} {appointments.length === 1 ? 'compromisso' : 'compromissos'}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={theme.accent} style={{ marginTop: 40 }} />
        ) : appointments.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface }]}>
            <View style={[styles.emptyIcon, { backgroundColor: theme.surfaceAlt }]}>
              <Stethoscope size={30} color={theme.text} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Nenhuma consulta agendada</Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              Todas as consultas e exames marcados para {activePatient?.name || 'seu familiar'} aparecerão aqui.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {appointments.map((apt) => {
              const dt = new Date(apt.date);
              const day = dt.getDate().toString().padStart(2, '0');
              const month = dt.toLocaleString('pt-BR', { month: 'short' }).replace('.', '').toUpperCase();

              return (
                <TouchableOpacity
                  key={apt.id}
                  activeOpacity={0.85}
                  onPress={() => openEditModal(apt)}
                  style={[styles.card, { backgroundColor: theme.surface }]}
                >
                  <View style={[styles.dateBox, { backgroundColor: theme.surfaceAlt }]}>
                    <Text style={[styles.dateDay, { color: theme.text }]}>{day}</Text>
                    <Text style={[styles.dateMonth, { color: theme.accent }]}>{month}</Text>
                  </View>

                  <View style={styles.cardInfo}>
                    <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={1}>
                      {apt.specialty}
                    </Text>
                    {!!apt.doctorName && (
                      <Text style={[styles.cardDoc, { color: theme.textMuted }]} numberOfLines={1}>
                        Dr(a). {apt.doctorName}
                      </Text>
                    )}
                    {!!apt.location && (
                      <View style={styles.locRow}>
                        <MapPin size={11} color={theme.textSubtle} />
                        <Text style={[styles.locText, { color: theme.textSubtle }]} numberOfLines={1}>
                          {apt.location}
                        </Text>
                      </View>
                    )}
                    <View style={styles.timePillRow}>
                      <View style={[styles.timePill, { backgroundColor: theme.canvas }]}>
                        <Clock size={12} color={theme.accent} />
                        <Text style={[styles.timePillText, { color: theme.accent }]}>{apt.time}</Text>
                      </View>
                      {apt.intensiveAlerts && (
                        <View style={styles.alertPill}>
                          <Text style={[styles.alertPillText, { color: theme.alert }]}>Alerta Intensivo</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <View style={[styles.arrowCircle, { backgroundColor: theme.surfaceAlt }]}>
                    <ArrowUpRight size={16} color={theme.text} strokeWidth={2.4} />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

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
                {editingApt ? 'Editar Consulta' : 'Nova Consulta'}
              </Text>
              <View style={styles.modalHeaderRight}>
                {editingApt && (
                  <TouchableOpacity
                    onPress={() => setConfirmDeleteOpen(true)}
                    style={[styles.deleteBtn, { backgroundColor: 'rgba(225, 29, 72, 0.12)' }]}
                    accessibilityLabel="Excluir consulta"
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
              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                placeholder="Especialidade (ex: Cardiologia)"
                placeholderTextColor={theme.textSubtle}
                value={specialty}
                onChangeText={setSpecialty}
              />
              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                placeholder="Médico(a) (opcional)"
                placeholderTextColor={theme.textSubtle}
                value={doctorName}
                onChangeText={setDoctorName}
              />

              <View style={styles.dateRow}>
                <TextInput
                  style={[styles.modalInput, { flex: 1, backgroundColor: theme.canvas, color: theme.text }]}
                  placeholder="Data (DD/MM/AAAA)"
                  placeholderTextColor={theme.textSubtle}
                  keyboardType="number-pad"
                  maxLength={10}
                  value={dateStr}
                  onChangeText={(v) => setDateStr(formatDateBR(v))}
                />
                <TouchableOpacity
                  style={[styles.calendarBtn, { backgroundColor: theme.surfaceAlt }]}
                  onPress={() => setShowDatePicker((prev) => !prev)}
                  accessibilityLabel="Abrir calendário"
                >
                  <Calendar size={20} color={theme.text} />
                </TouchableOpacity>
              </View>

              {showDatePicker && (
                <View style={styles.pickerWrap}>
                  <DateTimePicker
                    value={(() => {
                      const iso = parseBRDateToISO(dateStr);
                      return iso ? new Date(`${iso}T12:00:00`) : new Date();
                    })()}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'inline' : 'default'}
                    onChange={handleDateChange}
                  />
                  {Platform.OS === 'ios' && (
                    <TouchableOpacity
                      style={[styles.pickerDoneBtn, { backgroundColor: theme.surfaceAlt }]}
                      onPress={() => setShowDatePicker(false)}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: theme.text }}>
                        Confirmar data
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                placeholder="Horário (ex: 09:30)"
                placeholderTextColor={theme.textSubtle}
                keyboardType="number-pad"
                maxLength={5}
                value={timeStr}
                onChangeText={(v) => setTimeStr(formatTimeInput(v))}
              />
              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                placeholder="Local / Clínica (opcional)"
                placeholderTextColor={theme.textSubtle}
                value={location}
                onChangeText={setLocation}
              />
              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                placeholder="Preparo / Observações (opcional)"
                placeholderTextColor={theme.textSubtle}
                value={notes}
                onChangeText={setNotes}
              />

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
                    Alerta Intensivo
                  </Text>
                  <Text style={{ color: theme.textMuted, fontSize: 11 }}>
                    Notificações reforçadas para toda a família
                  </Text>
                </View>
                <Switch value={intensiveAlerts} onValueChange={setIntensiveAlerts} />
              </View>

              {!!formError && (
                <View style={styles.errorBox}>
                  <Text style={[styles.errorText, { color: theme.alert }]}>{formError}</Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
                disabled={saving || !specialty.trim()}
                onPress={() => void handleSave()}
              >
                {saving ? (
                  <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
                ) : (
                  <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                    {editingApt ? 'Salvar Alterações' : 'Salvar Consulta'}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <FeedbackModal
        visible={confirmDeleteOpen}
        title="Excluir consulta?"
        message={`Tem certeza que deseja excluir a consulta de "${editingApt?.specialty}"?`}
        type="warning"
        confirmText="Excluir"
        onConfirm={() => void handleDelete()}
        onClose={() => setConfirmDeleteOpen(false)}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    marginBottom: 18,
  },
  kicker: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  title: { fontSize: 26, fontWeight: '900', marginTop: 2 },
  newBtn: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  newBtnText: { fontSize: 12, fontWeight: '800' },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  subLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  countText: { fontSize: 12, fontWeight: '700' },
  emptyCard: { borderRadius: 28, padding: 32, alignItems: 'center' },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 31,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  list: { gap: 12 },
  card: {
    borderRadius: 26,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  dateBox: {
    width: 54,
    height: 62,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateDay: { fontSize: 20, fontWeight: '900' },
  dateMonth: { fontSize: 10, fontWeight: '800', marginTop: 2 },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  cardDoc: { fontSize: 12, marginTop: 2 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  locText: { fontSize: 11, flex: 1 },
  timePillRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  timePillText: { fontSize: 12, fontWeight: '700' },
  alertPill: {
    backgroundColor: 'rgba(225, 29, 72, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  alertPillText: { fontSize: 10, fontWeight: '800', color: '#E11D48' },
  arrowCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
  modalInput: {
    height: 50,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calendarBtn: {
    width: 50,
    height: 50,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerWrap: {
    alignItems: 'center',
    gap: 8,
  },
  pickerDoneBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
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

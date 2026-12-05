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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, Stethoscope, Clock, ArrowUpRight, X } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';

interface Appointment {
  id: string;
  specialty: string;
  doctorName?: string;
  date: string;
  time: string;
  location?: string;
  notes?: string;
  intensiveAlerts: boolean;
}

export function AppointmentsScreen() {
  const { activePatient, theme } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [specialty, setSpecialty] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [dateStr, setDateStr] = useState(new Date().toISOString().split('T')[0]);
  const [timeStr, setTimeStr] = useState('09:30');
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchAppointments = useCallback(async () => {
    if (!activePatient) return;
    try {
      setLoading(true);
      const data = await api.get(`/api/patients/${activePatient.id}/appointments`);
      setAppointments(data || []);
    } catch (err) {
      console.error('Erro ao buscar consultas:', err);
    } finally {
      setLoading(false);
    }
  }, [activePatient]);

  useEffect(() => {
    void fetchAppointments();
  }, [fetchAppointments]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAppointments();
    setRefreshing(false);
  };

  const handleSave = async () => {
    if (!activePatient || !specialty.trim()) return;
    setSaving(true);
    try {
      await api.post('/api/appointments', {
        patientId: activePatient.id,
        specialty: specialty.trim(),
        doctorName: doctorName.trim() || undefined,
        date: dateStr,
        time: timeStr,
        location: location.trim() || undefined,
        alertEnabled: true,
        alertHoursBefore: 2,
      });
      setIsAddOpen(false);
      setSpecialty('');
      setDoctorName('');
      setLocation('');
      await fetchAppointments();
    } catch (err) {
      console.error('Erro ao salvar consulta:', err);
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
            onPress={() => setIsAddOpen(true)}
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
                <View key={apt.id} style={[styles.card, { backgroundColor: theme.surface }]}>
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
                    <View style={styles.timePillRow}>
                      <View style={[styles.timePill, { backgroundColor: theme.canvas }]}>
                        <Clock size={12} color={theme.accent} />
                        <Text style={[styles.timePillText, { color: theme.accent }]}>{apt.time}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={[styles.arrowCircle, { backgroundColor: theme.surfaceAlt }]}>
                    <ArrowUpRight size={16} color={theme.text} strokeWidth={2.4} />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal visible={isAddOpen} transparent animationType="slide" onRequestClose={() => setIsAddOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.modalCard, { backgroundColor: theme.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Nova Consulta</Text>
              <TouchableOpacity onPress={() => setIsAddOpen(false)}>
                <X size={22} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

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
            <TextInput
              style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
              placeholder="Data (AAAA-MM-DD)"
              placeholderTextColor={theme.textSubtle}
              value={dateStr}
              onChangeText={setDateStr}
            />
            <TextInput
              style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
              placeholder="Horário (ex: 09:30)"
              placeholderTextColor={theme.textSubtle}
              value={timeStr}
              onChangeText={setTimeStr}
            />
            <TextInput
              style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
              placeholder="Local / Clínica (opcional)"
              placeholderTextColor={theme.textSubtle}
              value={location}
              onChangeText={setLocation}
            />

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
              disabled={saving || !specialty.trim()}
              onPress={() => void handleSave()}
            >
              {saving ? (
                <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
              ) : (
                <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                  Salvar Consulta
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 110 },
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
  timePillRow: { flexDirection: 'row', marginTop: 8 },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  timePillText: { fontSize: 12, fontWeight: '700' },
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
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  modalTitle: { fontSize: 20, fontWeight: '900' },
  modalInput: {
    height: 50,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  saveBtn: {
    height: 52,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
});

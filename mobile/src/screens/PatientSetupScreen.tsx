import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { HeartHandshake, Calendar } from 'lucide-react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';

function formatDateBR(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

function parseBRDateToISO(brDate: string): string | null {
  const clean = brDate.trim();
  if (!clean) return null;
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(clean);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > new Date().getFullYear()) {
    return null;
  }
  const dateObj = new Date(year, month - 1, day);
  if (
    dateObj.getFullYear() !== year ||
    dateObj.getMonth() !== month - 1 ||
    dateObj.getDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function PatientSetupScreen() {
  const { user, setActivePatient, theme } = useAuth();
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDateChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selected) {
      const dd = String(selected.getDate()).padStart(2, '0');
      const mm = String(selected.getMonth() + 1).padStart(2, '0');
      const yyyy = selected.getFullYear();
      setBirthDate(`${dd}/${mm}/${yyyy}`);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setError('');

    let isoBirthDate: string | undefined;
    if (birthDate.trim().length > 0) {
      const parsed = parseBRDateToISO(birthDate);
      if (!parsed) {
        setError('Informe uma data válida no formato DD/MM/AAAA (ex: 15/04/1952).');
        return;
      }
      isoBirthDate = parsed;
    }

    setIsLoading(true);
    try {
      const response = await api.post('/api/patients', {
        name: name.trim(),
        birthDate: isoBirthDate,
        userId: user?.id,
      });
      if (response?.id) {
        setActivePatient(response);
      }
    } catch (err: any) {
      setError(err?.message || 'Erro ao criar paciente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.canvas }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 24}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={styles.heroWrap}>
              <Image
                source={require('../../assets/onboarding-care-family.jpg')}
                style={styles.heroImg}
                resizeMode="cover"
              />
              <LinearGradient
                colors={['transparent', 'rgba(4, 39, 58, 0.88)']}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.heroContent}>
                <View style={styles.iconBox}>
                  <HeartHandshake size={20} color="#CBE6EB" />
                </View>
                <View>
                  <Text style={styles.kicker}>PRIMEIRO PASSO</Text>
                  <Text style={styles.heroTitle}>Configuração Inicial</Text>
                </View>
              </View>
            </View>

            <View style={styles.body}>
              <Text style={[styles.desc, { color: theme.textMuted }]}>
                Para começarmos, qual é o nome da primeira pessoa que receberá os cuidados da sua família?
              </Text>

              <View style={styles.field}>
                <Text style={[styles.label, { color: theme.text }]}>Nome do Paciente</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.canvas, color: theme.text }]}
                  placeholder="Ex: Dona Maria"
                  placeholderTextColor={theme.textSubtle}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: theme.text }]}>Data de Nascimento (Opcional)</Text>
                <View style={styles.dateRow}>
                  <TextInput
                    style={[styles.input, { flex: 1, backgroundColor: theme.canvas, color: theme.text }]}
                    placeholder="DD/MM/AAAA"
                    placeholderTextColor={theme.textSubtle}
                    keyboardType="number-pad"
                    maxLength={10}
                    value={birthDate}
                    onChangeText={(val) => setBirthDate(formatDateBR(val))}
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
                        const iso = parseBRDateToISO(birthDate);
                        return iso ? new Date(`${iso}T12:00:00`) : new Date(1960, 0, 1);
                      })()}
                      mode="date"
                      maximumDate={new Date()}
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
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
              </View>

              {!!error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <TouchableOpacity
                style={[
                  styles.btn,
                  { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' },
                  (!name.trim() || isLoading) && styles.disabled,
                ]}
                disabled={!name.trim() || isLoading}
                onPress={() => void handleSubmit()}
              >
                {isLoading ? (
                  <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
                ) : (
                  <Text style={[styles.btnText, { color: theme.isDark ? '#04273A' : '#FFFFFF' }]}>
                    Começar a usar
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 32,
    overflow: 'hidden',
  },
  heroWrap: {
    height: 150,
    justifyContent: 'flex-end',
  },
  heroImg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 20,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  kicker: {
    color: '#CBE6EB',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
  },
  body: {
    padding: 24,
    gap: 14,
  },
  desc: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    height: 52,
    borderRadius: 18,
    paddingHorizontal: 16,
    fontSize: 14,
    fontWeight: '500',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calendarBtn: {
    width: 52,
    height: 52,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerWrap: {
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  pickerDoneBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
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
  btn: {
    height: 54,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.45,
  },
});

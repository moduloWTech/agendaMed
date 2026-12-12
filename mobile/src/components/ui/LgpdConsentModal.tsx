import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Linking } from 'react-native';
import { ShieldCheck, Check } from 'lucide-react-native';
import type { ThemePalette } from '../../theme/tokens';

const LEGAL_BASE_URL = (process.env.EXPO_PUBLIC_WEB_URL || 'https://agendamed.mwtechnology.com.br').replace(/\/$/, '');

interface LgpdConsentModalProps {
  theme: ThemePalette;
  onAccept: () => Promise<void>;
  onLogout: () => Promise<void>;
}

export function LgpdConsentModal({ theme, onAccept, onLogout }: LgpdConsentModalProps) {
  const [accepted, setAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    if (!accepted) {
      setError('Marque a caixa acima para confirmar seu consentimento e continuar.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await onAccept();
    } catch (err: any) {
      setError(err?.message || 'Não foi possível registrar seu consentimento. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.overlay, { backgroundColor: theme.isDark ? '#0B131E' : '#F4F7FA' }]}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.iconBox}>
            <ShieldCheck size={24} color="#135E70" />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.badge}>PRIVACIDADE & LGPD</Text>
            <Text style={[styles.title, { color: theme.text }]}>Confirme seu consentimento</Text>
          </View>
        </View>

        <Text style={[styles.description, { color: theme.textMuted }]}>
          Para proteger seus dados e atender à Lei Geral de Proteção de Dados (LGPD), precisamos do seu consentimento
          explícito para o tratamento de informações de saúde registradas no AgendaMed.
        </Text>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            setAccepted((prev) => !prev);
            setError('');
          }}
          style={[
            styles.checkboxBox,
            {
              backgroundColor: theme.isDark ? '#162230' : '#F8FAFC',
              borderColor: accepted ? '#135E70' : theme.border,
            },
          ]}
        >
          <View
            style={[
              styles.checkbox,
              accepted
                ? { backgroundColor: '#135E70', borderColor: '#135E70' }
                : { backgroundColor: 'transparent', borderColor: '#94A3B8' },
            ]}
          >
            {accepted && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
          </View>
          <Text style={[styles.checkboxText, { color: theme.textMuted }]}>
            Li e concordo com os{' '}
            <Text
              style={styles.link}
              onPress={() => void Linking.openURL(`${LEGAL_BASE_URL}/termos`)}
            >
              Termos de Uso
            </Text>{' '}
            e a{' '}
            <Text
              style={styles.link}
              onPress={() => void Linking.openURL(`${LEGAL_BASE_URL}/privacidade`)}
            >
              Política de Privacidade
            </Text>
            , e autorizo o tratamento de{' '}
            <Text style={{ fontWeight: '700', color: theme.text }}>dados sensíveis de saúde</Text> no AgendaMed
            (LGPD, Art. 11).
          </Text>
        </TouchableOpacity>

        {!!error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.confirmBtn,
            { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' },
            (!accepted || isSubmitting) && styles.disabledBtn,
          ]}
          disabled={!accepted || isSubmitting}
          onPress={() => void handleConfirm()}
        >
          {isSubmitting ? (
            <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
          ) : (
            <Text style={[styles.confirmText, { color: theme.isDark ? '#04273A' : '#FFFFFF' }]}>
              Confirmar e continuar
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={() => void onLogout()}>
          <Text style={[styles.logoutText, { color: theme.textMuted }]}>Sair da conta</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#E4F5EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  badge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#135E70',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  checkboxBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  link: {
    color: '#135E70',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '600',
  },
  confirmBtn: {
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  disabledBtn: {
    opacity: 0.45,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '700',
  },
  logoutBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

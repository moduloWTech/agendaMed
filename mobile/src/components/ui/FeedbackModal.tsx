import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react-native';
import type { ThemePalette } from '../../theme/tokens';

interface FeedbackModalProps {
  visible: boolean;
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onClose: () => void;
  theme: ThemePalette;
}

export function FeedbackModal({
  visible,
  title,
  message,
  type = 'info',
  confirmText = 'Entendi',
  cancelText = 'Cancelar',
  onConfirm,
  onClose,
  theme,
}: FeedbackModalProps) {
  const iconColor =
    type === 'error'
      ? theme.alert
      : type === 'warning'
        ? '#D97706'
        : type === 'success'
          ? theme.success
          : theme.accent;

  const Icon =
    type === 'error' || type === 'warning'
      ? AlertTriangle
      : type === 'success'
        ? CheckCircle2
        : Info;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose} accessibilityLabel="Fechar">
            <X size={20} color={theme.textMuted} />
          </TouchableOpacity>

          <View style={[styles.iconCircle, { backgroundColor: `${iconColor}1A` }]}>
            <Icon size={28} color={iconColor} />
          </View>

          <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
          <Text style={[styles.message, { color: theme.textMuted }]}>{message}</Text>

          <View style={styles.actions}>
            {onConfirm && (
              <TouchableOpacity
                style={[styles.secondaryBtn, { backgroundColor: theme.surfaceAlt }]}
                onPress={onClose}
              >
                <Text style={[styles.secondaryText, { color: theme.text }]}>{cancelText}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: type === 'error' ? theme.alert : theme.isDark ? theme.primary : '#04273A',
                  flex: onConfirm ? 1 : undefined,
                  width: onConfirm ? undefined : '100%',
                },
              ]}
              onPress={() => {
                if (onConfirm) {
                  onConfirm();
                } else {
                  onClose();
                }
              }}
            >
              <Text
                style={[
                  styles.primaryText,
                  { color: type === 'error' ? '#FFFFFF' : theme.isDark ? '#04273A' : '#FFFFFF' },
                ]}
              >
                {confirmText}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 30,
    padding: 24,
    alignItems: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 6,
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  primaryBtn: {
    height: 48,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  primaryText: {
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  secondaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

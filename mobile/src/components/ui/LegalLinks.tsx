import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import type { ThemePalette } from '../../theme/tokens';
import { FeedbackModal } from './FeedbackModal';

const baseUrl = (process.env.EXPO_PUBLIC_WEB_URL || 'https://agendamed.mwtechnology.com.br').replace(/\/$/, '');
const links = [
  { path: '/privacidade', label: 'Política de Privacidade' },
  { path: '/termos', label: 'Termos de Uso' },
];

export function LegalLinks({ theme, inModal = false }: { theme: ThemePalette; inModal?: boolean }) {
  const [error, setError] = useState('');

  async function openDocument(path: string, label: string) {
    setError('');
    try {
      await WebBrowser.openBrowserAsync(baseUrl + path);
    } catch {
      setError(`Não foi possível abrir o documento “${label}”. Tente novamente.`);
    }
  }

  return (
    <View>
      <View style={styles.links}>
        {links.map(({ path, label }) => (
          <TouchableOpacity key={path} accessibilityRole="link" onPress={() => void openDocument(path, label)} style={styles.link}>
            <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {inModal ? (
        error ? <Text accessibilityRole="alert" style={{ color: theme.alert }}>{error}</Text> : null
      ) : (
        <FeedbackModal
          visible={Boolean(error)}
          title="Documento indisponível"
          message={error}
          type="error"
          onClose={() => setError('')}
          theme={theme}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 4 },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  label: { fontSize: 13, textDecorationLine: 'underline' },
});

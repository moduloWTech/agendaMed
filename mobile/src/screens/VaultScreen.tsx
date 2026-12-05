import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Linking,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, FileText, Image as ImageIcon, Download } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { api, API_URL } from '../services/api';

const CATEGORIES = [
  { id: 'all', label: 'Todos' },
  { id: 'recipe', label: 'Receitas' },
  { id: 'exam', label: 'Exames' },
  { id: 'report', label: 'Laudos' },
];

export function VaultScreen() {
  const { activePatient, theme } = useAuth();
  const [documents, setDocuments] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const fetchDocuments = useCallback(async () => {
    if (!activePatient) return;
    try {
      const data = await api.get(`/api/patients/${activePatient.id}/documents`);
      setDocuments(data || []);
    } catch (err) {
      console.error('Erro ao buscar documentos:', err);
    }
  }, [activePatient]);

  useEffect(() => {
    void fetchDocuments();
  }, [fetchDocuments]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDocuments();
    setRefreshing(false);
  };

  const filtered = documents.filter((doc) => {
    const matchText = doc.title?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCat = selectedCategory === 'all' || doc.category === selectedCategory;
    return matchText && matchCat;
  });

  const openDocument = (url?: string) => {
    if (!url) return;
    const finalUrl = url.startsWith('http') ? url : `${API_URL}${url}`;
    void Linking.openURL(finalUrl);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.canvas }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <Text style={[styles.kicker, { color: theme.accent }]}>COFRE DIGITAL</Text>
          <Text style={[styles.title, { color: theme.text }]}>Prontuário</Text>
        </View>

        <View style={[styles.searchBox, { backgroundColor: theme.surface }]}>
          <Search size={16} color={theme.textSubtle} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Buscar documento..."
            placeholderTextColor={theme.textSubtle}
            value={searchTerm}
            onChangeText={setSearchTerm}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.catPill,
                  {
                    backgroundColor: active
                      ? theme.isDark
                        ? '#CBE6EB'
                        : '#04273A'
                      : theme.surface,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.catText,
                    {
                      color: active
                        ? theme.isDark
                          ? '#04273A'
                          : '#FFFFFF'
                        : theme.textMuted,
                    },
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.countRow}>
          <Text style={[styles.subLabel, { color: theme.textSubtle }]}>DOCUMENTOS RECENTES</Text>
          <Text style={[styles.countText, { color: theme.accent }]}>Total: {filtered.length}</Text>
        </View>

        {filtered.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface }]}>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              Nenhum documento encontrado.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filtered.map((doc) => {
              const isPdf = doc.category === 'recipe';
              const Icon = isPdf ? FileText : ImageIcon;
              return (
                <View key={doc.id} style={[styles.docCard, { backgroundColor: theme.surface }]}>
                  <View style={styles.docLeft}>
                    <View
                      style={[
                        styles.docIconBox,
                        {
                          backgroundColor: isPdf ? 'rgba(225, 29, 72, 0.12)' : theme.surfaceAlt,
                        },
                      ]}
                    >
                      <Icon size={20} color={isPdf ? theme.alert : theme.text} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.docTitle, { color: theme.text }]} numberOfLines={1}>
                        {doc.title}
                      </Text>
                      <Text style={[styles.docDate, { color: theme.textSubtle }]}>
                        {new Date(doc.date).toLocaleDateString('pt-BR')}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.dlBtn, { backgroundColor: theme.surfaceAlt }]}
                    onPress={() => openDocument(doc.fileUrl)}
                  >
                    <Download size={16} color={theme.text} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 140 },
  header: { paddingTop: 10, marginBottom: 14 },
  kicker: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  title: { fontSize: 26, fontWeight: '900', marginTop: 2 },
  searchBox: {
    height: 48,
    borderRadius: 18,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '500' },
  catRow: { gap: 8, paddingBottom: 16 },
  catPill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999 },
  catText: { fontSize: 12, fontWeight: '800' },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  subLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  countText: { fontSize: 12, fontWeight: '700' },
  emptyCard: { borderRadius: 24, padding: 32, alignItems: 'center' },
  emptyText: { fontSize: 14, fontWeight: '600' },
  list: { gap: 12 },
  docCard: {
    borderRadius: 24,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  docLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  docIconBox: {
    width: 46,
    height: 46,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  docTitle: { fontSize: 15, fontWeight: '800' },
  docDate: { fontSize: 12, marginTop: 2 },
  dlBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

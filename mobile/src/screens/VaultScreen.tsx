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
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import {
  Search,
  FileText,
  Image as ImageIcon,
  Download,
  Plus,
  Camera,
  FileUp,
  Calendar,
  Trash2,
  X,
} from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { api, API_URL } from '../services/api';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';
import { FeedbackModal } from '../components/ui/FeedbackModal';

const CATEGORIES = [
  { id: 'all', label: 'Todos' },
  { id: 'recipe', label: 'Receitas' },
  { id: 'exam', label: 'Exames' },
  { id: 'report', label: 'Laudos' },
];

const DOC_TYPES = [
  { id: 'recipe', label: 'Receita' },
  { id: 'exam', label: 'Exame' },
  { id: 'report', label: 'Laudo' },
] as const;

function formatDateBR(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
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

export function VaultScreen() {
  const { activePatient, theme, refreshBilling } = useAuth();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const modalBottomPadding = keyboardHeight > 0 ? 18 : Math.max(insets.bottom + 24, 34);
  const [documents, setDocuments] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  // Add Document Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<'recipe' | 'exam' | 'report'>('recipe');
  const [docDateStr, setDocDateStr] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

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

  const openAddModal = () => {
    setDocTitle('');
    setDocCategory('recipe');
    setDocDateStr('');
    setShowDatePicker(false);
    setSelectedFile(null);
    setFormError('');
    setIsModalOpen(true);
  };

  const pickPhoto = async (fromCamera: boolean) => {
    try {
      const perm = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setFormError('Permissão negada para câmera ou galeria.');
        return;
      }
      const res = fromCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        setSelectedFile({
          uri: asset.uri,
          name: asset.fileName || `doc_${Date.now()}.jpg`,
          type: asset.mimeType || 'image/jpeg',
        });
        setFormError('');
      }
    } catch {
      setFormError('Não foi possível selecionar a imagem.');
    }
  };

  const pickPdfOrFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        setSelectedFile({
          uri: asset.uri,
          name: asset.name || `documento_${Date.now()}.pdf`,
          type: asset.mimeType || 'application/pdf',
        });
        setFormError('');
      }
    } catch {
      setFormError('Não foi possível selecionar o arquivo.');
    }
  };

  const handleDateChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selected) {
      const dd = String(selected.getDate()).padStart(2, '0');
      const mm = String(selected.getMonth() + 1).padStart(2, '0');
      const yyyy = selected.getFullYear();
      setDocDateStr(`${dd}/${mm}/${yyyy}`);
    }
  };

  const handleSaveDocument = async () => {
    if (!activePatient) return;
    setFormError('');

    if (!docTitle.trim()) {
      setFormError('Informe o título do documento.');
      return;
    }

    const isoDate = docDateStr.trim() ? parseBRDateToISO(docDateStr) : new Date().toISOString().split('T')[0];
    if (!isoDate) {
      setFormError('Informe uma data válida no formato DD/MM/AAAA.');
      return;
    }

    if (!selectedFile) {
      setFormError('Selecione uma foto ou arquivo PDF para enviar.');
      return;
    }

    setSaving(true);
    try {
      const safeFileName = (selectedFile.name || `documento_${Date.now()}.pdf`).replace(
        /[^a-zA-Z0-9._-]/g,
        '_'
      );
      const formData = new FormData();
      formData.append('file', {
        uri: selectedFile.uri,
        name: safeFileName,
        type: selectedFile.type || 'application/octet-stream',
      } as any);

      const uploadRes = await api.upload('/api/upload?purpose=document', formData);
      if (!uploadRes?.fileUrl) {
        throw new Error('Falha ao enviar o arquivo.');
      }

      await api.post('/api/documents', {
        title: docTitle.trim(),
        category: docCategory,
        date: new Date(`${isoDate}T12:00:00`).toISOString(),
        fileUrl: uploadRes.fileUrl,
        patientId: activePatient.id,
      });

      setIsModalOpen(false);
      await Promise.all([fetchDocuments(), refreshBilling()]);
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível salvar o documento.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDocument = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeleteTarget(null);
    try {
      await api.delete(`/api/documents/${targetId}`);
      await fetchDocuments();
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível excluir o documento.');
    }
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
          <View>
            <Text style={[styles.kicker, { color: theme.accent }]}>COFRE DIGITAL</Text>
            <Text style={[styles.title, { color: theme.text }]}>Prontuário</Text>
          </View>
          <TouchableOpacity
            style={[styles.newBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
            onPress={openAddModal}
          >
            <Plus size={16} color={theme.isDark ? '#04273A' : '#FFFFFF'} strokeWidth={2.6} />
            <Text style={[styles.newBtnText, { color: theme.isDark ? '#04273A' : '#FFFFFF' }]}>
              Enviar
            </Text>
          </TouchableOpacity>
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

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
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

                  <View style={styles.docActions}>
                    <TouchableOpacity
                      style={[styles.dlBtn, { backgroundColor: theme.surfaceAlt }]}
                      onPress={() => openDocument(doc.fileUrl)}
                      accessibilityLabel="Abrir documento"
                    >
                      <Download size={16} color={theme.text} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.dlBtn, { backgroundColor: 'rgba(225, 29, 72, 0.1)' }]}
                      onPress={() => setDeleteTarget(doc)}
                      accessibilityLabel="Excluir documento"
                    >
                      <Trash2 size={15} color={theme.alert} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal Enviar Documento */}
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
              <Text style={[styles.modalTitle, { color: theme.text }]}>Enviar Documento</Text>
              <TouchableOpacity onPress={() => setIsModalOpen(false)}>
                <X size={22} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScroll}
            >
              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.canvas, color: theme.text }]}
                placeholder="Título (ex: Receita Cardiologista)"
                placeholderTextColor={theme.textSubtle}
                value={docTitle}
                onChangeText={setDocTitle}
              />

              <View style={styles.typeRow}>
                {DOC_TYPES.map((dt) => {
                  const selected = docCategory === dt.id;
                  return (
                    <TouchableOpacity
                      key={dt.id}
                      onPress={() => setDocCategory(dt.id)}
                      style={[
                        styles.typeChip,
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
                        {dt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.dateRow}>
                <TextInput
                  style={[styles.modalInput, { flex: 1, backgroundColor: theme.canvas, color: theme.text }]}
                  placeholder="Data do documento (DD/MM/AAAA)"
                  placeholderTextColor={theme.textSubtle}
                  keyboardType="number-pad"
                  maxLength={10}
                  value={docDateStr}
                  onChangeText={(v) => setDocDateStr(formatDateBR(v))}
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
                      const iso = parseBRDateToISO(docDateStr);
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

              <View style={styles.attachRow}>
                <TouchableOpacity
                  style={[styles.attachBtn, { backgroundColor: theme.canvas }]}
                  onPress={() => void pickPhoto(true)}
                >
                  <Camera size={16} color={theme.text} />
                  <Text style={[styles.attachText, { color: theme.text }]}>Câmera</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.attachBtn, { backgroundColor: theme.canvas }]}
                  onPress={() => void pickPhoto(false)}
                >
                  <ImageIcon size={16} color={theme.text} />
                  <Text style={[styles.attachText, { color: theme.text }]}>Galeria</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.attachBtn, { backgroundColor: theme.canvas }]}
                  onPress={() => void pickPdfOrFile()}
                >
                  <FileUp size={16} color={theme.text} />
                  <Text style={[styles.attachText, { color: theme.text }]}>PDF</Text>
                </TouchableOpacity>
              </View>

              {selectedFile && (
                <View style={[styles.fileChip, { backgroundColor: theme.surfaceAlt }]}>
                  <FileText size={15} color={theme.accent} />
                  <Text style={[styles.fileChipText, { color: theme.text }]} numberOfLines={1}>
                    {selectedFile.name}
                  </Text>
                </View>
              )}

              {!!formError && (
                <View style={styles.errorBox}>
                  <Text style={[styles.errorText, { color: theme.alert }]}>{formError}</Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' }]}
                disabled={saving}
                onPress={() => void handleSaveDocument()}
              >
                {saving ? (
                  <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
                ) : (
                  <Text style={{ color: theme.isDark ? '#04273A' : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                    Salvar no Cofre
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <FeedbackModal
        visible={!!deleteTarget}
        title="Excluir documento?"
        message={`Deseja remover "${deleteTarget?.title}" do prontuário?`}
        type="warning"
        confirmText="Excluir"
        onConfirm={() => void handleDeleteDocument()}
        onClose={() => setDeleteTarget(null)}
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
    marginBottom: 14,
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
  docActions: { flexDirection: 'row', gap: 6 },
  dlBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
  modalTitle: { fontSize: 20, fontWeight: '900' },
  modalInput: {
    height: 50,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeChip: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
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
  pickerWrap: { alignItems: 'center', gap: 8 },
  pickerDoneBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999 },
  attachRow: { flexDirection: 'row', gap: 8 },
  attachBtn: {
    flex: 1,
    height: 46,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  attachText: { fontSize: 12, fontWeight: '700' },
  fileChip: {
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fileChipText: { flex: 1, fontSize: 12, fontWeight: '700' },
  errorBox: {
    backgroundColor: 'rgba(225, 29, 72, 0.1)',
    borderRadius: 14,
    padding: 12,
  },
  errorText: { color: '#E11D48', fontSize: 12, fontWeight: '600' },
  saveBtn: {
    height: 52,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
});

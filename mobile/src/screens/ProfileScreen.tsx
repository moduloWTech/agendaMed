import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User, Users, Sun, Moon, LogOut, Sparkles, ArrowUpRight } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';

export function ProfileScreen() {
  const { user, activePatient, billingStatus, logout, updateUserPreferences, theme } = useAuth();
  const [caregivers, setCaregivers] = useState<any[]>([]);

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
                  {user?.role === 'ADMIN' ? 'ADMIN' : 'CUIDADOR'}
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
        <View style={[styles.menuItem, { backgroundColor: theme.surface }]}>
          <View style={styles.menuLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceAlt }]}>
              <User size={18} color={theme.text} />
            </View>
            <View>
              <Text style={[styles.menuTitle, { color: theme.text }]}>
                {activePatient?.name || 'Nenhum paciente'}
              </Text>
              <Text style={[styles.menuSub, { color: theme.textSubtle }]}>Paciente ativo da família</Text>
            </View>
          </View>
        </View>

        {/* Plano da Família */}
        {billingStatus?.enabled && (
          <>
            <Text style={[styles.sectionLabel, { color: theme.textSubtle }]}>ASSINATURA</Text>
            <View style={[styles.menuItem, { backgroundColor: theme.surface }]}>
              <View style={styles.menuLeft}>
                <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceAlt }]}>
                  <Sparkles size={18} color={theme.accent} />
                </View>
                <View>
                  <Text style={[styles.menuTitle, { color: theme.text }]}>
                    Plano {billingStatus.plan === 'FAMILY' ? 'Família Ativo' : 'Gratuito'}
                  </Text>
                  <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                    {(billingStatus.storageUsedBytes / 1024 / 1024).toFixed(1)} MB de{' '}
                    {Math.round(billingStatus.storageLimitBytes / 1024 / 1024)} MB usados
                  </Text>
                </View>
              </View>
            </View>
          </>
        )}

        {/* Equipe de Cuidados */}
        <Text style={[styles.sectionLabel, { color: theme.textSubtle }]}>
          EQUIPE DE CUIDADOS ({caregivers.length})
        </Text>
        {caregivers.map((cg) => (
          <View key={cg.id} style={[styles.menuItem, { backgroundColor: theme.surface }]}>
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceAlt }]}>
                <Users size={18} color={theme.text} />
              </View>
              <View>
                <Text style={[styles.menuTitle, { color: theme.text }]}>{cg.name}</Text>
                <Text style={[styles.menuSub, { color: theme.textSubtle }]}>
                  {cg.role === 'ADMIN' ? 'Administrador' : 'Cuidador'} • {cg.phoneWhats}
                </Text>
              </View>
            </View>
          </View>
        ))}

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

        {/* Sair da Conta */}
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: theme.surface, marginTop: 12 }]}
          onPress={() => void logout()}
        >
          <View style={styles.menuLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: 'rgba(225, 29, 72, 0.12)' }]}>
              <LogOut size={18} color={theme.alert} />
            </View>
            <Text style={[styles.menuTitle, { color: theme.alert }]}>Sair da Conta</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 110 },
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
});

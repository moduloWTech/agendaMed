import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarHeart, Stethoscope, FolderHeart, User, Lock } from 'lucide-react-native';
import type { ThemePalette } from '../../theme/tokens';

export type TabKey = 'agenda' | 'consultas' | 'cofre' | 'perfil';

interface FloatingPillNavProps {
  currentTab: TabKey;
  onChangeTab: (tab: TabKey) => void;
  vaultLocked?: boolean;
  theme: ThemePalette;
}

export function FloatingPillNav({
  currentTab,
  onChangeTab,
  vaultLocked = false,
  theme,
}: FloatingPillNavProps) {
  const insets = useSafeAreaInsets();
  const items: { id: TabKey; label: string; icon: typeof CalendarHeart; locked?: boolean }[] = [
    { id: 'agenda', label: 'Agenda', icon: CalendarHeart },
    { id: 'consultas', label: 'Consultas', icon: Stethoscope },
    { id: 'cofre', label: 'Prontuário', icon: FolderHeart, locked: vaultLocked },
    { id: 'perfil', label: 'Perfil', icon: User },
  ];

  return (
    <View style={[styles.wrapper, { bottom: Math.max(insets.bottom, 12) + 12 }]} pointerEvents="box-none">
      <View
        style={[
          styles.pillBar,
          {
            backgroundColor: theme.navBg,
            borderColor: theme.isDark ? 'rgba(51, 65, 85, 0.8)' : 'rgba(255, 255, 255, 0.14)',
          },
        ]}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = !item.locked && currentTab === item.id;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.85}
              onPress={() => onChangeTab(item.id)}
              accessibilityLabel={item.label}
              style={[
                styles.tabBtn,
                item.locked
                  ? { width: 46, backgroundColor: 'rgba(255,255,255,0.05)', opacity: 0.55 }
                  : isActive
                    ? { backgroundColor: theme.navActiveBg, paddingHorizontal: 16 }
                    : { width: 46, backgroundColor: theme.navInactiveBg },
              ]}
            >
              <View style={styles.iconWrap}>
                <Icon
                  size={20}
                  color={isActive ? theme.navActiveText : theme.navInactiveText}
                  strokeWidth={isActive ? 2.4 : 2}
                />
                {item.locked && (
                  <Lock size={11} color="#CBD5E1" style={styles.lockBadge} />
                )}
              </View>
              {isActive && (
                <Text style={[styles.activeLabel, { color: theme.navActiveText }]} numberOfLines={1}>
                  {item.label}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  pillBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 370,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: '#04273A',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 14,
  },
  tabBtn: {
    height: 46,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  iconWrap: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockBadge: {
    position: 'absolute',
    top: -5,
    right: -7,
  },
  activeLabel: {
    fontSize: 12,
    fontWeight: '800',
  },
});

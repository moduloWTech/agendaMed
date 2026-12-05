import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pill, Users, Calendar, ShieldCheck, Heart, ChevronLeft, ChevronRight } from 'lucide-react-native';

export const ONBOARDING_STORAGE_KEY = 'agendamed_onboarding_completed';

interface OnboardingScreenProps {
  onComplete: () => void;
  onGoToLogin: () => void;
}

const SLIDES = [
  {
    id: 0,
    icon: Pill,
    image: require('../../assets/onboarding-care-routine.jpg'),
    highlight: 'Lembretes e Doses',
    title: 'Medicamentos na hora certa',
    subtitle: 'Receba lembretes pontuais e confirme cada dose ministrada com facilidade e precisão.',
  },
  {
    id: 1,
    icon: Users,
    image: require('../../assets/onboarding-care-family.jpg'),
    highlight: 'Cuidado em Equipe',
    title: 'Toda a família sincronizada',
    subtitle: 'Acompanhe em tempo real quem ministrou o remédio e coordene cuidadores e parentes no mesmo app.',
  },
  {
    id: 2,
    icon: Calendar,
    image: require('../../assets/onboarding-care-routine.jpg'),
    highlight: 'Consultas e Exames',
    title: 'Tenha sua agenda sempre em dia',
    subtitle: 'Consultas médicas, exames e procedimentos com alertas para você não perder nenhum compromisso.',
  },
  {
    id: 3,
    icon: ShieldCheck,
    image: require('../../assets/onboarding-care-family.jpg'),
    highlight: 'Cofre de Saúde',
    title: 'Documentos e laudos protegidos',
    subtitle: 'Guarde receitas, exames e cartões de vacina com total segurança e busca rápida.',
  },
  {
    id: 4,
    icon: Heart,
    image: require('../../assets/onboarding-care-family.jpg'),
    highlight: 'Cuidando de quem você ama',
    title: 'Estamos prontos!',
    subtitle: 'Agora vamos criar seu perfil e organizar a rotina de cuidados da sua família no AgendaMed.',
  },
];

export function OnboardingScreen({ onComplete, onGoToLogin }: OnboardingScreenProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const slide = SLIDES[currentSlide];
  const Icon = slide.icon;

  const finishOnboarding = async (goToLogin: boolean) => {
    await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, 'true').catch(() => {});
    if (goToLogin) onGoToLogin();
    else onComplete();
  };

  const handleNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      setCurrentSlide((prev) => prev + 1);
    } else {
      void finishOnboarding(false);
    }
  };

  return (
    <View style={styles.container}>
      <Image source={slide.image} style={styles.bgImage} resizeMode="cover" />
      <LinearGradient
        colors={['rgba(4, 39, 58, 0.62)', 'rgba(4, 39, 58, 0.25)', 'rgba(3, 25, 38, 0.96)']}
        locations={[0, 0.42, 0.85]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safeArea}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          {currentSlide > 0 ? (
            <TouchableOpacity
              onPress={() => setCurrentSlide((p) => p - 1)}
              style={styles.topIconBtn}
              accessibilityLabel="Slide anterior"
            >
              <ChevronLeft size={20} color="#FFFFFF" />
            </TouchableOpacity>
          ) : (
            <View style={styles.topSpacer} />
          )}

          <View style={styles.brandPill}>
            <Image source={require('../../assets/logo.png')} style={styles.brandLogo} resizeMode="contain" />
            <Text style={styles.brandText}>AgendaMed</Text>
          </View>

          {currentSlide < SLIDES.length - 1 ? (
            <TouchableOpacity onPress={() => void finishOnboarding(false)} style={styles.skipBtn}>
              <Text style={styles.skipText}>Pular</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.topSpacer} />
          )}
        </View>

        {/* Bottom Editorial Copy & Actions */}
        <View style={styles.bottomArea}>
          <View style={styles.highlightPill}>
            <Icon size={14} color="#CBE6EB" />
            <Text style={styles.highlightText}>{slide.highlight.toUpperCase()}</Text>
          </View>

          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.subtitle}>{slide.subtitle}</Text>

          <View style={styles.dotsRow}>
            {SLIDES.map((s, idx) => (
              <TouchableOpacity
                key={s.id}
                onPress={() => setCurrentSlide(idx)}
                style={[
                  styles.dot,
                  idx === currentSlide ? styles.dotActive : styles.dotInactive,
                ]}
              />
            ))}
          </View>

          <TouchableOpacity style={styles.ctaButton} onPress={handleNext} activeOpacity={0.9}>
            <Text style={styles.ctaText}>
              {currentSlide === SLIDES.length - 1 ? 'Vamos começar!' : 'Continuar'}
            </Text>
            <ChevronRight size={20} color="#04273A" />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => void finishOnboarding(true)} style={styles.loginLinkWrap}>
            <Text style={styles.loginLink}>
              Já tem uma conta? <Text style={styles.loginLinkBold}>Fazer Login</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#04273A',
  },
  bgImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  topSpacer: {
    width: 44,
    height: 44,
  },
  topIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  brandLogo: {
    width: 22,
    height: 22,
    borderRadius: 6,
  },
  brandText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  skipBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  skipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  bottomArea: {
    gap: 14,
  },
  highlightPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(203, 230, 235, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(203, 230, 235, 0.35)',
  },
  highlightText: {
    color: '#CBE6EB',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 35,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(226, 232, 240, 0.92)',
    lineHeight: 22,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 4,
  },
  dot: {
    height: 8,
    borderRadius: 99,
  },
  dotActive: {
    width: 32,
    backgroundColor: '#CBE6EB',
  },
  dotInactive: {
    width: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
  },
  ctaButton: {
    height: 56,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  ctaText: {
    color: '#04273A',
    fontSize: 16,
    fontWeight: '900',
  },
  loginLinkWrap: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  loginLink: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '500',
  },
  loginLinkBold: {
    color: '#CBE6EB',
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
});

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  PanResponder,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  ScrollView,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import {
  ChevronsUp,
  ChevronLeft,
  ChevronRight,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Phone,
  Sparkles,
  Check,
  CheckCircle2,
} from 'lucide-react-native';
import { LegalLinks } from '../components/ui/LegalLinks';
import { useAuth } from '../contexts/AuthContext';

WebBrowser.maybeCompleteAuthSession();

interface AuthScreenProps {
  onShowOnboarding: () => void;
  initialSheetOpen?: boolean;
}

export function AuthScreen({ onShowOnboarding, initialSheetOpen = false }: AuthScreenProps) {
  const { login, register, loginWithGoogle, theme } = useAuth();

  const googleClientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '';
  const googleAndroidClientId =
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || googleClientId;
  const googleIosClientId =
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || googleClientId;
  const isGoogleConfigured = Boolean(googleClientId || googleAndroidClientId || googleIosClientId);

  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: googleClientId || 'unconfigured-google-client-id',
    androidClientId: googleAndroidClientId || 'unconfigured-google-android-client-id',
    iosClientId: googleIosClientId || 'unconfigured-google-ios-client-id',
  });

  const [isSheetOpen, setIsSheetOpen] = useState(initialSheetOpen);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);

  const [name, setName] = useState('');
  const [phoneWhats, setPhoneWhats] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [lgpdAccepted, setLgpdAccepted] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.authentication?.idToken || response.params?.id_token;
      if (!idToken) {
        setErrorMsg('Não foi possível obter o token de autenticação do Google.');
        return;
      }
      setIsLoading(true);
      setErrorMsg('');
      loginWithGoogle(idToken)
        .catch((err: any) => {
          setErrorMsg(err?.message || 'Falha na autenticação com Google.');
        })
        .finally(() => setIsLoading(false));
    } else if (response?.type === 'error') {
      setErrorMsg('Falha ao conectar com o Google. Verifique a configuração OAuth.');
    }
  }, [response, loginWithGoogle]);

  // Floating chevron animation
  const floatAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -8, duration: 950, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 950, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  // Swipe up gesture on 3D Cover
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 15,
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy < -40) {
          setIsSheetOpen(true);
        }
      },
    })
  ).current;

  const formatPhone = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 11);
    if (raw.length <= 2) return raw;
    if (raw.length <= 6) return `(${raw.slice(0, 2)}) ${raw.slice(2)}`;
    if (raw.length <= 10) return `(${raw.slice(0, 2)}) ${raw.slice(2, 6)}-${raw.slice(6)}`;
    return `(${raw.slice(0, 2)}) ${raw.slice(2, 7)}-${raw.slice(7, 11)}`;
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) return;
    setIsLoading(true);
    setErrorMsg('');
    try {
      await login(email.trim(), password);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Falha no login. Verifique seu e-mail e senha.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!name.trim() || phoneWhats.length < 10 || !email.trim() || password.length < 6) return;
    if (!lgpdAccepted) {
      setErrorMsg('É necessário aceitar os Termos de Uso, a Política de Privacidade e o tratamento de dados sensíveis de saúde (LGPD).');
      return;
    }
    setIsLoading(true);
    setErrorMsg('');
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phoneWhats,
        password,
        acceptedTerms: true,
        acceptedPrivacy: true,
        acceptedHealthData: true,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Falha ao criar conta. Verifique os dados informados.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrevStep = () => {
    setErrorMsg('');
    if (wizardStep > 1) {
      setWizardStep((prev) => (prev - 1) as 1 | 2 | 3);
    } else {
      setMode('login');
    }
  };

  return (
    <View style={styles.container} {...(!isSheetOpen ? panResponder.panHandlers : {})}>
      <Image
        source={require('../../assets/hero-login-3d.jpg')}
        style={[styles.bgImage, isSheetOpen ? styles.bgCompact : undefined]}
        resizeMode="cover"
      />
      <LinearGradient
        colors={
          isSheetOpen
            ? ['rgba(4, 39, 58, 0.48)', 'rgba(4, 39, 58, 0.45)', 'rgba(4, 39, 58, 0.95)']
            : ['rgba(4, 39, 58, 0.45)', 'rgba(4, 39, 58, 0.15)', 'rgba(2, 20, 31, 0.96)']
        }
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          {isSheetOpen && mode === 'register' ? (
            <TouchableOpacity onPress={handlePrevStep} style={styles.topBtn}>
              <ChevronLeft size={20} color="#FFFFFF" />
            </TouchableOpacity>
          ) : (
            <View style={styles.topSpacer} />
          )}

          <View style={styles.brandPill}>
            <Image source={require('../../assets/logo.png')} style={styles.brandLogo} resizeMode="contain" />
            <Text style={styles.brandText}>AgendaMed</Text>
          </View>

          {isSheetOpen && mode === 'register' ? (
            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>{wizardStep}/3</Text>
            </View>
          ) : (
            <View style={styles.topSpacer} />
          )}
        </View>

        {/* ESTADO 1: CAPA 3D COM SETA FLUTUANTE NO PÉ DA TELA */}
        {!isSheetOpen && (
          <View style={styles.coverContent}>
            <View style={styles.coverPill}>
              <Sparkles size={14} color="#CBE6EB" />
              <Text style={styles.coverPillText}>CUIDADO EM FAMÍLIA</Text>
            </View>

            <Text style={styles.coverTitle}>
              Acompanhe cada dose com <Text style={styles.coverTitleAccent}>tranquilidade.</Text>
            </Text>

            <Text style={styles.coverSubtitle}>
              Lembretes pontuais, consultas e prontuário sincronizados para toda a família.
            </Text>

            <TouchableOpacity
              style={styles.chevronArea}
              onPress={() => setIsSheetOpen(true)}
              activeOpacity={0.85}
              accessibilityLabel="Abrir tela de login"
            >
              <Animated.View style={[styles.chevronCircle, { transform: [{ translateY: floatAnim }] }]}>
                <ChevronsUp size={28} color="#FFFFFF" strokeWidth={2.2} />
              </Animated.View>
              <Text style={styles.chevronLabel}>Toque ou arraste para entrar</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ESTADO 2: HERO COMPACTO + BOTTOM SHEET DE LOGIN / CADASTRO */}
        {isSheetOpen && (
          <KeyboardAvoidingView
            style={styles.sheetWrapper}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {!keyboardVisible && (
              <View style={styles.compactGreeting}>
                <Text style={styles.greetingKicker}>
                  {mode === 'login' ? 'BEM-VINDO DE VOLTA' : `CADASTRO FAMILIAR • PASSO ${wizardStep} DE 3`}
                </Text>
                <Text style={styles.greetingTitle}>
                  {mode === 'login' ? 'Cuidado diário sempre à mão.' : 'Vamos configurar sua família.'}
                </Text>
              </View>
            )}

            <View
              style={[
                styles.sheet,
                { backgroundColor: theme.surface },
              ]}
            >
              <TouchableOpacity
                onPress={() => setIsSheetOpen(false)}
                style={[styles.sheetHandle, { backgroundColor: theme.border }]}
                accessibilityLabel="Recolher formulário de login"
              />

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.sheetScroll}
                keyboardShouldPersistTaps="handled"
              >
                {mode === 'login' && (
                  <View style={styles.formBlock}>
                    <Text style={[styles.formTitle, { color: theme.text }]}>Acesse sua conta</Text>
                    <Text style={[styles.formSubtitle, { color: theme.textMuted }]}>
                      Entre para acompanhar a rotina e os medicamentos da sua família.
                    </Text>

                    <TouchableOpacity
                      style={[
                        styles.googleBtn,
                        {
                          backgroundColor: theme.isDark ? theme.surfaceAlt : '#FFFFFF',
                          borderColor: theme.border,
                        },
                        (!request || isLoading) && styles.disabledBtn,
                      ]}
                      disabled={!request || isLoading}
                      onPress={() => {
                        setErrorMsg('');
                        void promptAsync();
                      }}
                    >
                      <Text style={styles.googleG}>G</Text>
                      <Text style={[styles.googleText, { color: theme.text }]}>
                        Continuar com Google
                      </Text>
                    </TouchableOpacity>

                    <View style={styles.dividerRow}>
                      <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
                      <Text style={[styles.dividerLabel, { color: theme.textSubtle }]}>
                        OU COM E-MAIL
                      </Text>
                      <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
                    </View>

                    <View style={styles.fieldGroup}>
                      <Text style={[styles.fieldLabel, { color: theme.text }]}>E-mail</Text>
                      <View style={[styles.inputBox, { backgroundColor: theme.canvas }]}>
                        <Mail size={16} color={theme.textSubtle} />
                        <TextInput
                          style={[styles.input, { color: theme.text }]}
                          placeholder="seu@email.com"
                          placeholderTextColor={theme.textSubtle}
                          autoCapitalize="none"
                          keyboardType="email-address"
                          value={email}
                          onChangeText={setEmail}
                        />
                      </View>
                    </View>

                    <View style={styles.fieldGroup}>
                      <Text style={[styles.fieldLabel, { color: theme.text }]}>Senha</Text>
                      <View style={[styles.inputBox, { backgroundColor: theme.canvas }]}>
                        <Lock size={16} color={theme.textSubtle} />
                        <TextInput
                          style={[styles.input, { color: theme.text }]}
                          placeholder="••••••••"
                          placeholderTextColor={theme.textSubtle}
                          secureTextEntry={!showPassword}
                          value={password}
                          onChangeText={setPassword}
                        />
                        <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
                          {showPassword ? (
                            <EyeOff size={18} color={theme.textSubtle} />
                          ) : (
                            <Eye size={18} color={theme.textSubtle} />
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>

                    {!!errorMsg && (
                      <View style={styles.errorBox}>
                        <Text style={styles.errorText}>{errorMsg}</Text>
                      </View>
                    )}

                    <TouchableOpacity
                      style={[
                        styles.submitBtn,
                        { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' },
                        (isLoading || !email || !password) && styles.disabledBtn,
                      ]}
                      disabled={isLoading || !email || !password}
                      onPress={() => void handleLogin()}
                    >
                      {isLoading ? (
                        <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
                      ) : (
                        <Text
                          style={[
                            styles.submitText,
                            { color: theme.isDark ? '#04273A' : '#FFFFFF' },
                          ]}
                        >
                          Acessar Conta
                        </Text>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.switchLink}
                      onPress={() => {
                        setMode('register');
                        setWizardStep(1);
                        setErrorMsg('');
                      }}
                    >
                      <Text style={[styles.switchLinkText, { color: theme.textMuted }]}>
                        Não tem uma conta?{' '}
                        <Text style={[styles.switchLinkBold, { color: theme.isDark ? '#CBE6EB' : '#04273A' }]}>
                          Criar conta familiar
                        </Text>
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.tourBtn} onPress={onShowOnboarding}>
                      <Sparkles size={14} color={theme.accent} />
                      <Text style={[styles.tourText, { color: theme.textMuted }]}>
                        Ver apresentação do app
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {mode === 'register' && (
                  <View style={styles.formBlock}>
                    {wizardStep === 1 && (
                      <>
                        <Text style={[styles.formTitle, { color: theme.text }]}>Como você se chama?</Text>
                        <Text style={[styles.formSubtitle, { color: theme.textMuted }]}>
                          Vamos começar com o seu nome completo.
                        </Text>

                        <TouchableOpacity
                          style={[
                            styles.googleBtn,
                            {
                              backgroundColor: theme.isDark ? theme.surfaceAlt : '#FFFFFF',
                              borderColor: theme.border,
                            },
                            (!request || isLoading) && styles.disabledBtn,
                          ]}
                          disabled={!request || isLoading}
                          onPress={() => {
                            setErrorMsg('');
                            void promptAsync();
                          }}
                        >
                          <Text style={styles.googleG}>G</Text>
                          <Text style={[styles.googleText, { color: theme.text }]}>
                            Inscrever-se com Google
                          </Text>
                        </TouchableOpacity>

                        <View style={styles.dividerRow}>
                          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
                          <Text style={[styles.dividerLabel, { color: theme.textSubtle }]}>
                            OU DIGITE SEU NOME
                          </Text>
                          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
                        </View>

                        <View style={styles.fieldGroup}>
                          <Text style={[styles.fieldLabel, { color: theme.text }]}>Nome Completo</Text>
                          <View style={[styles.inputBox, { backgroundColor: theme.canvas }]}>
                            <TextInput
                              style={[styles.input, { color: theme.text }]}
                              placeholder="Ex: Maria Silva"
                              placeholderTextColor={theme.textSubtle}
                              value={name}
                              onChangeText={setName}
                            />
                          </View>
                        </View>

                        <TouchableOpacity
                          style={[
                            styles.submitBtn,
                            { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' },
                            name.trim().length < 2 && styles.disabledBtn,
                          ]}
                          disabled={name.trim().length < 2}
                          onPress={() => setWizardStep(2)}
                        >
                          <Text style={[styles.submitText, { color: theme.isDark ? '#04273A' : '#FFFFFF' }]}>
                            Continuar
                          </Text>
                          <ChevronRight size={18} color={theme.isDark ? '#04273A' : '#FFFFFF'} />
                        </TouchableOpacity>
                      </>
                    )}

                    {wizardStep === 2 && (
                      <>
                        <Text style={[styles.formTitle, { color: theme.text }]}>Qual seu WhatsApp?</Text>
                        <Text style={[styles.formSubtitle, { color: theme.textMuted }]}>
                          Usaremos para alertas importantes e comunicação da família.
                        </Text>

                        <View style={styles.fieldGroup}>
                          <Text style={[styles.fieldLabel, { color: theme.text }]}>WhatsApp (com DDD)</Text>
                          <View style={[styles.inputBox, { backgroundColor: theme.canvas }]}>
                            <Phone size={16} color={theme.textSubtle} />
                            <TextInput
                              style={[styles.input, { color: theme.text }]}
                              placeholder="(11) 99999-9999"
                              placeholderTextColor={theme.textSubtle}
                              keyboardType="phone-pad"
                              maxLength={15}
                              value={formatPhone(phoneWhats)}
                              onChangeText={(v) => setPhoneWhats(v.replace(/\D/g, '').slice(0, 11))}
                            />
                          </View>
                        </View>

                        <TouchableOpacity
                          style={[
                            styles.submitBtn,
                            { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' },
                            phoneWhats.length < 10 && styles.disabledBtn,
                          ]}
                          disabled={phoneWhats.length < 10}
                          onPress={() => setWizardStep(3)}
                        >
                          <Text style={[styles.submitText, { color: theme.isDark ? '#04273A' : '#FFFFFF' }]}>
                            Continuar
                          </Text>
                          <ChevronRight size={18} color={theme.isDark ? '#04273A' : '#FFFFFF'} />
                        </TouchableOpacity>
                      </>
                    )}

                    {wizardStep === 3 && (
                      <>
                        <Text style={[styles.formTitle, { color: theme.text }]}>Como você vai acessar?</Text>
                        <Text style={[styles.formSubtitle, { color: theme.textMuted }]}>
                          Crie suas credenciais para entrar com total segurança.
                        </Text>

                        <View style={styles.fieldGroup}>
                          <Text style={[styles.fieldLabel, { color: theme.text }]}>E-mail</Text>
                          <View style={[styles.inputBox, { backgroundColor: theme.canvas }]}>
                            <Mail size={16} color={theme.textSubtle} />
                            <TextInput
                              style={[styles.input, { color: theme.text }]}
                              placeholder="seu@email.com"
                              placeholderTextColor={theme.textSubtle}
                              autoCapitalize="none"
                              keyboardType="email-address"
                              value={email}
                              onChangeText={setEmail}
                            />
                          </View>
                        </View>

                        <View style={styles.fieldGroup}>
                          <Text style={[styles.fieldLabel, { color: theme.text }]}>Criar Senha</Text>
                          <View style={[styles.inputBox, { backgroundColor: theme.canvas }]}>
                            <Lock size={16} color={theme.textSubtle} />
                            <TextInput
                              style={[styles.input, { color: theme.text }]}
                              placeholder="Mínimo 6 caracteres"
                              placeholderTextColor={theme.textSubtle}
                              secureTextEntry={!showPassword}
                              value={password}
                              onChangeText={setPassword}
                            />
                            <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
                              {showPassword ? (
                                <EyeOff size={18} color={theme.textSubtle} />
                              ) : (
                                <Eye size={18} color={theme.textSubtle} />
                              )}
                            </TouchableOpacity>
                          </View>
                        </View>

                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => {
                            setLgpdAccepted((prev) => !prev);
                            setErrorMsg('');
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'flex-start',
                            gap: 10,
                            padding: 12,
                            borderRadius: 14,
                            borderWidth: 1,
                            borderColor: lgpdAccepted ? '#135E70' : theme.border,
                            backgroundColor: theme.isDark ? '#162230' : '#F8FAFC',
                            marginTop: 8,
                          }}
                        >
                          <View
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 6,
                              borderWidth: 2,
                              borderColor: lgpdAccepted ? '#135E70' : '#94A3B8',
                              backgroundColor: lgpdAccepted ? '#135E70' : 'transparent',
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginTop: 2,
                            }}
                          >
                            {lgpdAccepted && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                          </View>
                          <Text style={{ flex: 1, fontSize: 12, lineHeight: 17, color: theme.textMuted }}>
                            Li e concordo com os{' '}
                            <Text
                              style={{ color: '#135E70', fontWeight: '700', textDecorationLine: 'underline' }}
                              onPress={() =>
                                void Linking.openURL(
                                  `${(process.env.EXPO_PUBLIC_WEB_URL || 'https://agendamed.mwtechnology.com.br').replace(/\/$/, '')}/termos`
                                )
                              }
                            >
                              Termos de Uso
                            </Text>{' '}
                            e a{' '}
                            <Text
                              style={{ color: '#135E70', fontWeight: '700', textDecorationLine: 'underline' }}
                              onPress={() =>
                                void Linking.openURL(
                                  `${(process.env.EXPO_PUBLIC_WEB_URL || 'https://agendamed.mwtechnology.com.br').replace(/\/$/, '')}/privacidade`
                                )
                              }
                            >
                              Política de Privacidade
                            </Text>
                            , e autorizo o tratamento de{' '}
                            <Text style={{ fontWeight: '700', color: theme.text }}>dados sensíveis de saúde</Text> (LGPD, Art. 11).
                          </Text>
                        </TouchableOpacity>

                        {!!errorMsg && (
                          <View style={styles.errorBox}>
                            <Text style={styles.errorText}>{errorMsg}</Text>
                          </View>
                        )}

                        <TouchableOpacity
                          style={[
                            styles.submitBtn,
                            { backgroundColor: theme.isDark ? '#CBE6EB' : '#04273A' },
                            (isLoading || !email || password.length < 6 || !lgpdAccepted) && styles.disabledBtn,
                          ]}
                          disabled={isLoading || !email || password.length < 6 || !lgpdAccepted}
                          onPress={() => void handleRegister()}
                        >
                          {isLoading ? (
                            <ActivityIndicator color={theme.isDark ? '#04273A' : '#FFFFFF'} />
                          ) : (
                            <>
                              <CheckCircle2 size={18} color={theme.isDark ? '#04273A' : '#FFFFFF'} />
                              <Text style={[styles.submitText, { color: theme.isDark ? '#04273A' : '#FFFFFF' }]}>
                                Concluir Cadastro
                              </Text>
                            </>
                          )}
                        </TouchableOpacity>
                      </>
                    )}

                    <TouchableOpacity
                      style={styles.switchLink}
                      onPress={() => {
                        setMode('login');
                        setErrorMsg('');
                      }}
                    >
                      <Text style={[styles.switchLinkText, { color: theme.textMuted }]}>
                        Já tem uma conta?{' '}
                        <Text style={[styles.switchLinkBold, { color: theme.isDark ? '#CBE6EB' : '#04273A' }]}>
                          Fazer Login
                        </Text>
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
                <LegalLinks theme={theme} />
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        )}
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
  bgCompact: {
    height: '42%',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  topSpacer: {
    width: 40,
    height: 40,
  },
  topBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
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
  stepPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  stepPillText: {
    color: '#CBE6EB',
    fontWeight: '800',
    fontSize: 12,
  },
  coverContent: {
    paddingHorizontal: 28,
    paddingBottom: 38,
    gap: 14,
  },
  coverPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  coverPillText: {
    color: '#CBE6EB',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  coverTitle: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 40,
    letterSpacing: -0.8,
  },
  coverTitleAccent: {
    color: '#CBE6EB',
    fontStyle: 'italic',
    fontWeight: '700',
  },
  coverSubtitle: {
    fontSize: 14,
    color: 'rgba(226, 232, 240, 0.88)',
    lineHeight: 20,
    maxWidth: 300,
    marginBottom: 16,
  },
  chevronArea: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  chevronCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chevronLabel: {
    color: '#CBE6EB',
    fontSize: 12,
    fontWeight: '700',
  },
  sheetWrapper: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  compactGreeting: {
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 18,
  },
  greetingKicker: {
    color: '#CBE6EB',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  greetingTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  sheetHandle: {
    width: 48,
    height: 5,
    borderRadius: 99,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetScroll: {
    paddingBottom: 72,
  },
  formBlock: {
    gap: 14,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  formSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 4,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 2,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    paddingHorizontal: 14,
    height: 52,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  errorBox: {
    backgroundColor: 'rgba(225, 29, 72, 0.1)',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.25)',
  },
  errorText: {
    color: '#E11D48',
    fontSize: 12,
    fontWeight: '600',
  },
  submitBtn: {
    height: 54,
    borderRadius: 999,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  submitText: {
    fontSize: 15,
    fontWeight: '800',
  },
  disabledBtn: {
    opacity: 0.45,
  },
  switchLink: {
    alignItems: 'center',
    paddingTop: 8,
  },
  switchLinkText: {
    fontSize: 13,
    fontWeight: '500',
  },
  switchLinkBold: {
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  tourBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  tourText: {
    fontSize: 12,
    fontWeight: '600',
  },
  googleBtn: {
    height: 50,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  googleG: {
    fontSize: 16,
    fontWeight: '900',
    color: '#EA4335',
  },
  googleText: {
    fontSize: 14,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});

import { useState, useRef } from 'react';
import {
  Sparkles,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  ChevronsUp,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { LgpdConsentCheckbox } from '../legal/LgpdConsentCheckbox';
import { GoogleLogin } from '@react-oauth/google';
import logoImg from '../../assets/logo.png';

interface MobileAuthWizardProps {
  onShowOnboarding: () => void;
  initialSheetOpen?: boolean;
}

export function MobileAuthWizard({
  onShowOnboarding,
  initialSheetOpen = true,
}: MobileAuthWizardProps) {
  const { login, register, loginWithGoogle } = useAuth();

  const [isSheetOpen, setIsSheetOpen] = useState(initialSheetOpen);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);

  // Touch gesture refs for swipe-up cover -> login sheet
  const touchStartY = useRef<number>(0);

  // Form Fields
  const [name, setName] = useState('');
  const [phoneWhats, setPhoneWhats] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Status & Feedback
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Formata telefone para exibição: (11) 99999-9999
  const formatPhone = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 11);
    if (raw.length <= 2) return raw;
    if (raw.length <= 6) return `(${raw.slice(0, 2)}) ${raw.slice(2)}`;
    if (raw.length <= 10) return `(${raw.slice(0, 2)}) ${raw.slice(2, 6)}-${raw.slice(6)}`;
    return `(${raw.slice(0, 2)}) ${raw.slice(2, 7)}-${raw.slice(7, 11)}`;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawDigits = e.target.value.replace(/\D/g, '').slice(0, 11);
    setPhoneWhats(rawDigits);
  };

  const handleCoverTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleCoverTouchEnd = (e: React.TouchEvent) => {
    const deltaY = touchStartY.current - e.changedTouches[0].clientY;
    if (deltaY > 45) {
      setIsSheetOpen(true);
    }
  };

  // Submissão do Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setIsLoading(true);
    setErrorMsg('');

    try {
      await login(email, password);
    } catch (err: any) {
      setErrorMsg(err.message || 'Falha no login. Verifique seu e-mail e senha.');
    } finally {
      setIsLoading(false);
    }
  };

  // Submissão do Cadastro (Final Step)
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phoneWhats || !email || !password) return;
    if (!lgpdAccepted) {
      setErrorMsg('É necessário aceitar os Termos de Uso, a Política de Privacidade e o tratamento de dados sensíveis de saúde (LGPD).');
      return;
    }
    setIsLoading(true);
    setErrorMsg('');

    try {
      await register({
        name,
        email,
        phoneWhats,
        password,
        acceptedTerms: true,
        acceptedPrivacy: true,
        acceptedHealthData: true,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Falha ao criar conta. Verifique os dados informados.');
    } finally {
      setIsLoading(false);
    }
  };

  // Login com Google
  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (!credentialResponse.credential) return;
    setIsLoading(true);
    setErrorMsg('');
    try {
      await loginWithGoogle(credentialResponse.credential);
    } catch (err: any) {
      setErrorMsg(err.message || 'Falha na autenticação com Google.');
    } finally {
      setIsLoading(false);
    }
  };

  // Avançar / Voltar no Wizard
  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (wizardStep === 1 && name.trim().length >= 2) {
      setWizardStep(2);
    } else if (wizardStep === 2 && phoneWhats.length >= 10) {
      setWizardStep(3);
    }
  };

  const handlePrevStep = () => {
    setErrorMsg('');
    if (wizardStep > 1) {
      setWizardStep((prev) => (prev - 1) as any);
    } else {
      setMode('login');
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-[#04273A] relative overflow-hidden flex flex-col justify-between"
      onTouchStart={!isSheetOpen ? handleCoverTouchStart : undefined}
      onTouchEnd={!isSheetOpen ? handleCoverTouchEnd : undefined}
    >
      {/* Full-Bleed 3D Hero Image Backdrop */}
      <div
        className={`absolute inset-x-0 top-0 transition-all duration-700 ease-out pointer-events-none ${
          isSheetOpen ? 'h-[36vh]' : 'h-full'
        }`}
      >
        <img
          src="/images/hero-login-3d.jpg"
          alt=""
          aria-hidden="true"
          className={`w-full h-full object-cover object-center transition-transform duration-700 ease-out ${
            isSheetOpen ? 'scale-105' : 'scale-100'
          }`}
        />
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            isSheetOpen
              ? 'bg-gradient-to-b from-[#04273A]/45 via-[#04273A]/35 to-[#04273A]/95'
              : 'bg-gradient-to-b from-[#04273A]/45 via-transparent to-[#02141F]/95'
          }`}
        />
      </div>

      {/* Top Progress Bar (Visible in Register Mode) */}
      {isSheetOpen && mode === 'register' && (
        <div className="fixed top-0 left-0 right-0 h-1.5 bg-white/15 z-50">
          <div
            className="h-full bg-gradient-to-r from-[#CBE6EB] to-cyan-400 transition-all duration-300 ease-out"
            style={{ width: `${(wizardStep / 3) * 100}%` }}
          />
        </div>
      )}

      {/* Top Header Bar over 3D Hero */}
      <div className="relative z-20 flex items-center justify-between px-5 pt-5">
        {isSheetOpen && mode === 'register' ? (
          <button
            type="button"
            onClick={handlePrevStep}
            className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white active:scale-95 transition-all cursor-pointer"
            aria-label="Voltar etapa anterior"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-10 h-10" />
        )}

        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/15">
          <img src={logoImg} alt="AgendaMed" className="w-6 h-6 rounded-lg object-contain" />
          <span className="font-extrabold tracking-tight text-white text-sm">AgendaMed</span>
        </div>

        {isSheetOpen && mode === 'register' ? (
          <span className="text-xs font-bold text-[#CBE6EB] bg-white/15 backdrop-blur-md border border-white/20 px-3 py-1.5 rounded-full">
            {wizardStep}/3
          </span>
        ) : (
          <div className="w-10 h-10" />
        )}
      </div>

      {/* ============================================================ */}
      {/* ESTADO 1: CAPA 3D COM SETA FLUTUANTE NO PÉ DA TELA           */}
      {/* ============================================================ */}
      {!isSheetOpen && (
        <div className="relative z-20 mt-auto px-7 pb-10 flex flex-col items-start justify-end min-h-[55vh] animate-in fade-in duration-500">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 backdrop-blur-md border border-white/20 text-[11px] font-bold text-[#CBE6EB] uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Cuidado em Família
          </span>

          <h1 className="text-4xl font-black text-white tracking-tight leading-[1.08] mb-3 max-w-xs">
            Acompanhe cada dose com{' '}
            <span className="italic font-semibold text-[#CBE6EB]">tranquilidade.</span>
          </h1>

          <p className="text-sm text-slate-200/85 leading-relaxed max-w-xs mb-10">
            Lembretes pontuais, consultas e prontuário sincronizados para toda a família.
          </p>

          {/* Seta Flutuante no Pé da Tela — abre o Login */}
          <div className="w-full flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsSheetOpen(true)}
              aria-label="Abrir tela de login"
              className="group flex flex-col items-center gap-1.5 py-2 px-6 rounded-full cursor-pointer focus:outline-none"
            >
              <span className="w-14 h-14 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 flex items-center justify-center text-white shadow-xl shadow-black/30 animate-float-up transition-colors">
                <ChevronsUp className="w-7 h-7" strokeWidth={2.2} />
              </span>
              <span className="text-xs font-semibold text-[#CBE6EB]/95 tracking-wide mt-1">
                Toque ou arraste para entrar
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* ESTADO 2: HERO COMPACTO + BOTTOM SHEET DE LOGIN / CADASTRO   */}
      {/* ============================================================ */}
      {isSheetOpen && (
        <>
          {/* Compact Greeting over 3D Hero */}
          <div className="relative z-20 px-6 pt-6 pb-5 animate-in fade-in duration-500">
            <p className="text-xs font-bold uppercase tracking-widest text-[#CBE6EB] mb-1">
              {mode === 'login' ? 'Bem-vindo de volta' : `Cadastro familiar • Passo ${wizardStep} de 3`}
            </p>
            <h1 className="text-2xl font-black text-white tracking-tight leading-tight">
              {mode === 'login'
                ? 'Cuidado diário sempre à mão.'
                : 'Vamos configurar sua família.'}
            </h1>
          </div>

          {/* Rounded Rising Sheet (Light & Dark Adaptive) */}
          <div className="relative z-20 flex-1 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-t-[36px] px-6 pt-3 pb-7 shadow-[0_-16px_48px_rgba(0,0,0,0.28)] flex flex-col justify-between animate-in slide-in-from-bottom-8 duration-500">
            {/* Subtle Sheet Handle (click to peek back at 3D cover) */}
            <button
              type="button"
              onClick={() => setIsSheetOpen(false)}
              aria-label="Recolher formulário de login"
              className="w-12 h-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-full mx-auto mb-5 transition-colors cursor-pointer"
            />

            <div className="max-w-sm mx-auto w-full my-auto">
              {/* ============================================================ */}
              {/* 📱 FLUXO 1: LOGIN (Entrar)                                  */}
              {/* ============================================================ */}
              {mode === 'login' && (
                <div className="animate-in fade-in duration-300 flex flex-col">
                  <div className="mb-5">
                    <h2 className="text-2xl font-black text-[#04273A] dark:text-white tracking-tight">
                      Acesse sua conta
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1">
                      Entre para acompanhar a rotina e os medicamentos da sua família.
                    </p>
                  </div>

                  {/* Google One-Tap / Button */}
                  <div className="w-full mb-4 flex justify-center">
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() => setErrorMsg('Falha ao conectar com o Google.')}
                      shape="pill"
                      theme="outline"
                      size="large"
                      text="signin_with"
                      width="100%"
                    />
                  </div>

                  <div className="relative flex py-2 items-center w-full">
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                    <span className="flex-shrink-0 mx-4 text-slate-400 dark:text-slate-500 text-[11px] uppercase font-bold tracking-wider">
                      ou com e-mail
                    </span>
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                  </div>

                  <form onSubmit={handleLoginSubmit} className="w-full flex flex-col gap-3.5 mt-2">
                    <div className="text-left">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        E-mail
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          required
                          placeholder="seu@email.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-[#F4F7FA] dark:bg-slate-800/90 border border-transparent focus:border-[#04273A] dark:focus:border-cyan-400 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium transition-all"
                        />
                      </div>
                    </div>

                    <div className="text-left">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Senha
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-10 pr-11 py-3.5 rounded-2xl bg-[#F4F7FA] dark:bg-slate-800/90 border border-transparent focus:border-[#04273A] dark:focus:border-cyan-400 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[#04273A] dark:hover:text-white cursor-pointer"
                          aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {errorMsg && (
                      <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-rose-600 dark:text-rose-300 text-xs text-left leading-relaxed font-medium">
                        {errorMsg}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isLoading || !email || !password}
                      className="w-full mt-2 py-4 rounded-full bg-[#04273A] dark:bg-[#CBE6EB] hover:bg-[#175C7A] dark:hover:bg-white active:scale-[0.98] text-white dark:text-[#04273A] font-bold text-sm shadow-lg shadow-[#04273A]/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isLoading ? (
                        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <span>Acessar Conta</span>
                      )}
                    </button>
                  </form>

                  <div className="mt-5 flex flex-col items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setWizardStep(1);
                        setErrorMsg('');
                      }}
                      className="text-xs text-slate-500 dark:text-slate-400 hover:text-[#04273A] dark:hover:text-cyan-300 font-medium transition-colors cursor-pointer"
                    >
                      Não tem uma conta?{' '}
                      <span className="text-[#04273A] dark:text-[#CBE6EB] font-bold underline underline-offset-4">
                        Criar conta familiar
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onShowOnboarding}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#04273A] dark:hover:text-white transition-colors py-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#175C7A] dark:text-[#CBE6EB]" />
                      <span>Ver apresentação do app</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* 📱 FLUXO 2: CADASTRO PASSO A PASSO (Wizard)                  */}
              {/* ============================================================ */}
              {mode === 'register' && (
                <div>
                  {/* ETAPA 1: NOME */}
                  {wizardStep === 1 && (
                    <form onSubmit={handleNextStep} className="animate-in fade-in duration-300 flex flex-col">
                      <div className="mb-5">
                        <h2 className="text-2xl font-black text-[#04273A] dark:text-white tracking-tight">
                          Como você se chama?
                        </h2>
                        <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1">
                          Vamos começar com o seu nome completo.
                        </p>
                      </div>

                      {/* Google Quick Signup */}
                      <div className="w-full mb-4 flex justify-center">
                        <GoogleLogin
                          onSuccess={handleGoogleSuccess}
                          onError={() => setErrorMsg('Falha ao conectar com o Google.')}
                          shape="pill"
                          theme="outline"
                          size="large"
                          text="signup_with"
                          width="100%"
                        />
                      </div>

                      <div className="relative flex py-2 items-center w-full">
                        <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                        <span className="flex-shrink-0 mx-4 text-slate-400 dark:text-slate-500 text-[11px] uppercase font-bold tracking-wider">
                          ou digite seu nome
                        </span>
                        <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                      </div>

                      <div className="w-full text-left mt-2">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                          Nome Completo
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          placeholder="Ex: Maria Silva"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-4 py-3.5 rounded-2xl bg-[#F4F7FA] dark:bg-slate-800/90 border border-transparent focus:border-[#04273A] dark:focus:border-cyan-400 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium transition-all"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={name.trim().length < 2}
                        className="w-full mt-6 py-4 rounded-full bg-[#04273A] dark:bg-[#CBE6EB] hover:bg-[#175C7A] dark:hover:bg-white active:scale-[0.98] text-white dark:text-[#04273A] font-bold text-sm shadow-lg shadow-[#04273A]/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Continuar</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <div className="mt-5 flex flex-col items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMode('login')}
                          className="text-xs text-slate-500 dark:text-slate-400 hover:text-[#04273A] dark:hover:text-cyan-300 font-medium transition-colors cursor-pointer"
                        >
                          Já tem uma conta?{' '}
                          <span className="text-[#04273A] dark:text-[#CBE6EB] font-bold underline underline-offset-4">
                            Fazer Login
                          </span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* ETAPA 2: WHATSAPP */}
                  {wizardStep === 2 && (
                    <form onSubmit={handleNextStep} className="animate-in fade-in duration-300 flex flex-col">
                      <div className="mb-5">
                        <h2 className="text-2xl font-black text-[#04273A] dark:text-white tracking-tight">
                          Qual seu WhatsApp?
                        </h2>
                        <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1">
                          Usaremos para alertas importantes e comunicação da família.
                        </p>
                      </div>

                      <div className="w-full text-left mt-1">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                          WhatsApp (com DDD)
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            required
                            autoFocus
                            placeholder="(11) 99999-9999"
                            value={formatPhone(phoneWhats)}
                            onChange={handlePhoneChange}
                            maxLength={15}
                            className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-[#F4F7FA] dark:bg-slate-800/90 border border-transparent focus:border-[#04273A] dark:focus:border-cyan-400 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium tracking-wide transition-all"
                          />
                        </div>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5 block">
                          Apenas números (DDD + 9 dígitos)
                        </span>
                      </div>

                      <button
                        type="submit"
                        disabled={phoneWhats.length < 10}
                        className="w-full mt-6 py-4 rounded-full bg-[#04273A] dark:bg-[#CBE6EB] hover:bg-[#175C7A] dark:hover:bg-white active:scale-[0.98] text-white dark:text-[#04273A] font-bold text-sm shadow-lg shadow-[#04273A]/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Continuar</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <div className="mt-5 flex flex-col items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMode('login')}
                          className="text-xs text-slate-500 dark:text-slate-400 hover:text-[#04273A] dark:hover:text-cyan-300 font-medium transition-colors cursor-pointer"
                        >
                          Já tem uma conta?{' '}
                          <span className="text-[#04273A] dark:text-[#CBE6EB] font-bold underline underline-offset-4">
                            Fazer Login
                          </span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* ETAPA 3: EMAIL E SENHA */}
                  {wizardStep === 3 && (
                    <form onSubmit={handleRegisterSubmit} className="animate-in fade-in duration-300 flex flex-col">
                      <div className="mb-5">
                        <h2 className="text-2xl font-black text-[#04273A] dark:text-white tracking-tight">
                          Como você vai acessar?
                        </h2>
                        <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1">
                          Crie suas credenciais para entrar com total segurança.
                        </p>
                      </div>

                      <div className="w-full flex flex-col gap-3.5">
                        <div className="text-left">
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                            E-mail
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="email"
                              required
                              autoFocus
                              placeholder="seu@email.com"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-[#F4F7FA] dark:bg-slate-800/90 border border-transparent focus:border-[#04273A] dark:focus:border-cyan-400 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium transition-all"
                            />
                          </div>
                        </div>

                        <div className="text-left">
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                            Criar Senha
                          </label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type={showPassword ? 'text' : 'password'}
                              required
                              minLength={6}
                              placeholder="Mínimo 6 caracteres"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              className="w-full pl-10 pr-11 py-3.5 rounded-2xl bg-[#F4F7FA] dark:bg-slate-800/90 border border-transparent focus:border-[#04273A] dark:focus:border-cyan-400 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium transition-all"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[#04273A] dark:hover:text-white cursor-pointer"
                              aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <LgpdConsentCheckbox
                          id="mobile-wizard-lgpd-consent"
                          checked={lgpdAccepted}
                          onChange={(checked) => {
                            setLgpdAccepted(checked);
                            if (checked) setErrorMsg('');
                          }}
                        />

                        {errorMsg && (
                          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-rose-600 dark:text-rose-300 text-xs text-left leading-relaxed font-medium">
                            {errorMsg}
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={isLoading || !email || password.length < 6 || !lgpdAccepted}
                          className="w-full mt-2 py-4 rounded-full bg-[#04273A] dark:bg-[#CBE6EB] hover:bg-[#175C7A] dark:hover:bg-white active:scale-[0.98] text-white dark:text-[#04273A] font-bold text-sm shadow-lg shadow-[#04273A]/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {isLoading ? (
                            <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Concluir Cadastro</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="mt-5 flex flex-col items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMode('login')}
                          className="text-xs text-slate-500 dark:text-slate-400 hover:text-[#04273A] dark:hover:text-cyan-300 font-medium transition-colors cursor-pointer"
                        >
                          Já tem uma conta?{' '}
                          <span className="text-[#04273A] dark:text-[#CBE6EB] font-bold underline underline-offset-4">
                            Fazer Login
                          </span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* Footer Legal Terms */}
            <div className="pt-5 text-center">
              <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight">
                Ao continuar, você concorda com nossos <a className="underline" href="/termos" target="_blank" rel="noopener noreferrer">Termos de Uso</a> e{' '}
                <a className="underline" href="/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</a>.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

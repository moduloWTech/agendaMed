import { useState, useEffect } from 'react';
import { LoginForm } from '../components/auth/LoginForm';
import { MobileOnboarding } from '../components/onboarding/MobileOnboarding';
import { MobileAuthWizard } from '../components/auth/MobileAuthWizard';
import { Pill, Users, FileText, ShieldCheck, CheckCircle2 } from 'lucide-react';
import logoImg from '../assets/logo.png';

export function LoginScreen() {
  const [mobileView, setMobileView] = useState<'onboarding' | 'auth'>('auth');
  const [openSheetImmediately, setOpenSheetImmediately] = useState(false);

  useEffect(() => {
    const isCompleted = localStorage.getItem('agendamed_onboarding_completed') === 'true';
    if (!isCompleted) {
      setMobileView('onboarding');
    }
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#F4F7FA] dark:bg-slate-950 overflow-x-hidden">
      {/* ============================================================ */}
      {/* 📱 MOBILE EXCLUSIVE VIEW (< md:)                             */}
      {/* ============================================================ */}
      <div className="block md:hidden min-h-screen w-full">
        {mobileView === 'onboarding' ? (
          <MobileOnboarding
            onComplete={() => {
              setOpenSheetImmediately(false);
              setMobileView('auth');
            }}
            onGoToLogin={() => {
              setOpenSheetImmediately(true);
              setMobileView('auth');
            }}
          />
        ) : (
          <MobileAuthWizard
            initialSheetOpen={openSheetImmediately}
            onShowOnboarding={() => setMobileView('onboarding')}
          />
        )}
      </div>

      {/* ============================================================ */}
      {/* 🖥️ DESKTOP & TABLET VIEW (Visible on md:)                    */}
      {/* ============================================================ */}
      <div className="hidden md:flex min-h-screen w-full flex-row">
        {/* Left 3D Visual Hero Panel */}
        <div className="md:w-1/2 lg:w-[56%] bg-[#04273A] text-white p-10 lg:p-14 flex flex-col justify-between relative overflow-hidden shrink-0">
          {/* Full-bleed 3D Hero Image */}
          <img
            src="/images/hero-login-3d.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55 scale-105 pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#04273A]/90 via-[#04273A]/65 to-[#02141F]/95 pointer-events-none" />

          {/* Top Logo Branding */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-2 flex items-center justify-center shadow-lg">
              <img src={logoImg} alt="AgendaMed" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight text-white block leading-none">AgendaMed</span>
              <span className="text-[11px] font-bold text-[#CBE6EB] uppercase tracking-widest block mt-1">
                Plataforma de Cuidados em Saúde
              </span>
            </div>
          </div>

          {/* Center Hero Content & Value Prop */}
          <div className="relative z-10 my-auto py-8 max-w-xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/15 text-xs font-semibold text-[#CBE6EB] mb-6">
              <CheckCircle2 className="w-4 h-4 text-[#CBE6EB]" />
              <span>Rotina de saúde 100% sob controle</span>
            </div>

            <h1 className="text-3xl lg:text-5xl font-black tracking-tight text-white leading-[1.1] mb-4">
              Cuidado e carinho em família com{' '}
              <span className="text-[#CBE6EB]">tecnologia e precisão.</span>
            </h1>

            <p className="text-slate-200/85 text-sm lg:text-base leading-relaxed mb-8">
              Acompanhe a administração de medicamentos no horário exato, coordene cuidadores e familiares na mesma escala e gere laudos clínicos para médicos.
            </p>

            {/* 4 Feature Glass Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-2xl bg-white/8 backdrop-blur-md border border-white/12 flex items-start gap-3 hover:bg-white/12 transition-colors">
                <div className="w-9 h-9 rounded-xl bg-[#CBE6EB]/20 text-[#CBE6EB] flex items-center justify-center shrink-0">
                  <Pill className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Alertas de Medicação</h4>
                  <p className="text-[11px] text-slate-300 mt-0.5">Notificações no minuto exato para cada remédio.</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/8 backdrop-blur-md border border-white/12 flex items-start gap-3 hover:bg-white/12 transition-colors">
                <div className="w-9 h-9 rounded-xl bg-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Equipe Multidisciplinar</h4>
                  <p className="text-[11px] text-slate-300 mt-0.5">Plantonistas e familiares sincronizados.</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/8 backdrop-blur-md border border-white/12 flex items-start gap-3 hover:bg-white/12 transition-colors">
                <div className="w-9 h-9 rounded-xl bg-sky-400/20 text-sky-300 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Relatórios em PDF</h4>
                  <p className="text-[11px] text-slate-300 mt-0.5">Laudos prontos com taxa de adesão clínica.</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/8 backdrop-blur-md border border-white/12 flex items-start gap-3 hover:bg-white/12 transition-colors">
                <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Segurança & LGPD</h4>
                  <p className="text-[11px] text-slate-300 mt-0.5">Acesso restrito com permissões de administrador.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Footer Assurance */}
          <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-300/80">
            <span>© {new Date().getFullYear()} AgendaMed • Todos os direitos reservados</span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-300" /> Ambiente Criptografado
            </span>
          </div>
        </div>

        {/* Right Airy Auth Panel */}
        <div className="md:w-1/2 lg:w-[44%] flex items-center justify-center bg-[#F4F7FA] dark:bg-slate-950 p-8 lg:p-12 relative z-10">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}

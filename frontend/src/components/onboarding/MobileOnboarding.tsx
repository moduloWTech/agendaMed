import { useState, useRef, useEffect } from 'react';
import { Pill, Users, Calendar, ShieldCheck, Heart, ChevronLeft, ChevronRight } from 'lucide-react';
import logoImg from '../../assets/logo.png';

interface MobileOnboardingProps {
  onComplete: () => void;
  onGoToLogin: () => void;
}

interface SlideData {
  id: number;
  icon: any;
  image: string;
  title: string;
  subtitle: string;
  highlight: string;
}

const SLIDES: SlideData[] = [
  {
    id: 0,
    icon: Pill,
    image: '/images/onboarding-care-routine.jpg',
    title: 'Medicamentos na hora certa',
    subtitle: 'Receba lembretes pontuais e confirme cada dose ministrada com facilidade e precisão.',
    highlight: 'Lembretes e Doses',
  },
  {
    id: 1,
    icon: Users,
    image: '/images/onboarding-care-family.jpg',
    title: 'Toda a família sincronizada',
    subtitle: 'Acompanhe em tempo real quem ministrou o remédio e coordene cuidadores e parentes no mesmo app.',
    highlight: 'Cuidado em Equipe',
  },
  {
    id: 2,
    icon: Calendar,
    image: '/images/onboarding-care-routine.jpg',
    title: 'Tenha sua agenda sempre em dia',
    subtitle: 'Consultas médicas, exames e procedimentos com alertas para você não perder nenhum compromisso.',
    highlight: 'Consultas e Exames',
  },
  {
    id: 3,
    icon: ShieldCheck,
    image: '/images/onboarding-care-family.jpg',
    title: 'Documentos e laudos protegidos',
    subtitle: 'Guarde receitas, receitas digitais, exames e cartões de vacina com total segurança e busca rápida.',
    highlight: 'Cofre de Saúde',
  },
  {
    id: 4,
    icon: Heart,
    image: '/images/onboarding-care-family.jpg',
    title: 'Estamos prontos!',
    subtitle: 'Agora vamos criar seu perfil e organizar a rotina de cuidados da sua família no AgendaMed.',
    highlight: 'Cuidando de quem você ama',
  },
];

export function MobileOnboarding({ onComplete, onGoToLogin }: MobileOnboardingProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);

  const slide = SLIDES[currentSlide];
  const IconComponent = slide.icon;

  const handleNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      setCurrentSlide((prev) => prev + 1);
    } else {
      localStorage.setItem('agendamed_onboarding_completed', 'true');
      onComplete();
    }
  };

  const handlePrev = () => {
    if (currentSlide > 0) {
      setCurrentSlide((prev) => prev - 1);
    }
  };

  const handleSkip = () => {
    localStorage.setItem('agendamed_onboarding_completed', 'true');
    onComplete();
  };

  const handleLoginClick = () => {
    localStorage.setItem('agendamed_onboarding_completed', 'true');
    onGoToLogin();
  };

  // Touch swipe handling
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current - touchEndX.current > 60) {
      handleNext();
    } else if (touchEndX.current - touchStartX.current > 60) {
      handlePrev();
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }, [currentSlide]);

  return (
    <div
      className="min-h-screen w-full bg-[#04273A] text-white flex flex-col justify-between p-6 relative overflow-hidden select-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Full-bleed Editorial Photography Background */}
      <img
        key={slide.image}
        src={slide.image}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 scale-[1.02] pointer-events-none"
      />
      {/* Editorial Scrim Gradient — crisp readability at top and bottom while keeping photo alive */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#04273A]/65 via-[#04273A]/30 to-[#04273A]/95 pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-[#031926] via-[#04273A]/90 to-transparent pointer-events-none" />

      {/* Top Header Bar */}
      <div className="relative z-10 flex items-center justify-between pt-2">
        {currentSlide > 0 ? (
          <button
            type="button"
            onClick={handlePrev}
            className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white active:scale-95 transition-all cursor-pointer"
            aria-label="Voltar slide anterior"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-11 h-11" />
        )}

        {/* Center Brand Pill */}
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/15">
          <img src={logoImg} alt="AgendaMed" className="w-6 h-6 rounded-lg object-contain" />
          <span className="font-extrabold tracking-tight text-white text-sm">AgendaMed</span>
        </div>

        {/* Skip button (visible on steps 0-3) */}
        {currentSlide < SLIDES.length - 1 ? (
          <button
            type="button"
            onClick={handleSkip}
            className="text-xs font-bold text-white/90 hover:text-white px-3.5 py-2 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 transition-colors cursor-pointer"
          >
            Pular
          </button>
        ) : (
          <div className="w-11 h-11" />
        )}
      </div>

      {/* Bottom Editorial Content + Controls */}
      <div className="relative z-10 mt-auto flex flex-col gap-5 pb-2">
        {/* Highlight Pill + Editorial Typography */}
        <div key={slide.id} className="animate-in fade-in slide-in-from-bottom-3 duration-400 text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#CBE6EB]/20 backdrop-blur-md border border-[#CBE6EB]/30 text-[11px] font-bold text-[#CBE6EB] uppercase tracking-wider mb-4">
            <IconComponent className="w-3.5 h-3.5 text-[#CBE6EB]" />
            <span>{slide.highlight}</span>
          </div>

          <h2 className="text-[30px] sm:text-4xl font-black text-white tracking-tight leading-[1.12] mb-3">
            {slide.title}
          </h2>

          <p className="text-slate-200/90 text-sm sm:text-base leading-relaxed max-w-sm">
            {slide.subtitle}
          </p>
        </div>

        {/* Step Indicators (Pill Dots) */}
        <div className="flex items-center gap-2 pt-1" role="tablist" aria-label="Progresso do onboarding">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrentSlide(idx)}
              aria-label={`Ir para etapa ${idx + 1}`}
              aria-selected={currentSlide === idx}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                currentSlide === idx
                  ? 'w-8 bg-[#CBE6EB] shadow-md shadow-cyan-400/30'
                  : 'w-2 bg-white/30 hover:bg-white/50'
              }`}
            />
          ))}
        </div>

        {/* Main Action Pill Button */}
        <button
          type="button"
          onClick={handleNext}
          className="w-full py-4 rounded-full bg-white hover:bg-[#CBE6EB] text-[#04273A] font-extrabold text-base shadow-xl shadow-black/25 flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
        >
          <span>{currentSlide === SLIDES.length - 1 ? 'Vamos começar!' : 'Continuar'}</span>
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Secondary Login Link */}
        <div className="flex flex-col items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={handleLoginClick}
            className="text-xs text-slate-300 hover:text-white font-medium transition-colors py-1 cursor-pointer"
          >
            Já tem uma conta? <span className="text-[#CBE6EB] font-bold underline underline-offset-4">Fazer Login</span>
          </button>

          <p className="text-[10px] text-slate-400/90 text-center leading-tight">
            Ao continuar, você concorda com nossos <a className="underline" href="/termos" target="_blank" rel="noopener noreferrer">Termos de Uso</a> e <a className="underline" href="/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</a>.
          </p>
        </div>
      </div>
    </div>
  );
}

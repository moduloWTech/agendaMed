import { useState, useEffect, useCallback } from 'react';
import { Plus, Sparkles, Pill, Calendar, Clock, TrendingUp, Stethoscope, MapPin, FileText, ArrowUpRight } from 'lucide-react';
import { WeeklyCarousel } from '../components/agenda/WeeklyCarousel';
import { MedicationList, type DailyScheduleStats } from '../components/agenda/MedicationList';
import { ProfileHeader } from '../components/agenda/ProfileHeader';
import { AddMedicationWizard } from '../components/agenda/AddMedicationWizard';
import { MedicalReportModal } from '../components/reports/MedicalReportModal';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';

interface NextAppointmentSummary {
  id: string;
  specialty: string;
  doctorName?: string;
  date: string;
  time: string;
  location?: string;
}

export function AgendaScreen() {
  const { activePatient, user } = useAuth();
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [dailyStats, setDailyStats] = useState<DailyScheduleStats>({ total: 0, completed: 0, nextTime: null });
  const [nextAppointment, setNextAppointment] = useState<NextAppointmentSummary | null>(null);
  const [billingEnabled, setBillingEnabled] = useState(false);
  const [billingPlan, setBillingPlan] = useState<'FREE' | 'FAMILY' | 'LEGACY' | null>(null);

  const handleStatsChange = useCallback((stats: DailyScheduleStats) => {
    setDailyStats(stats);
  }, []);

  useEffect(() => {
    if (!activePatient) return;
    let mounted = true;
    api
      .get(`/api/patients/${activePatient.id}/appointments`)
      .then((data: NextAppointmentSummary[]) => {
        if (!mounted || !Array.isArray(data) || data.length === 0) {
          if (mounted) setNextAppointment(null);
          return;
        }
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const upcoming = data
          .filter((a) => new Date(a.date).getTime() >= now.getTime())
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        setNextAppointment(upcoming[0] || data[0] || null);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [activePatient]);

  useEffect(() => {
    if (import.meta.env.VITE_BILLING_ENABLED !== 'true') return;
    let mounted = true;
    api
      .get('/api/billing/status')
      .then((status) => {
        if (mounted) {
          setBillingEnabled(Boolean(status?.enabled));
          setBillingPlan(status?.enabled ? status.plan : null);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const handleOpenReport = () => {
    if (billingEnabled && billingPlan === 'FREE') {
      window.dispatchEvent(
        new CustomEvent('billing:required', { detail: 'Gerar relatórios PDF faz parte do plano Família.' })
      );
      return;
    }
    setIsReportModalOpen(true);
  };

  const formattedDateHeader = selectedDate.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });

  const adherencePercent =
    dailyStats.total > 0 ? Math.round((dailyStats.completed / dailyStats.total) * 100) : 100;

  return (
    <div className="w-full">
      {/* ============================================================ */}
      {/* 📱 MODO MOBILE V2 — LEVE, AREJADO E MODERNO (< md)           */}
      {/* ============================================================ */}
      <div className="flex flex-col w-full min-h-screen bg-[#F4F7FA] dark:bg-slate-950 md:hidden pb-28 animate-in fade-in duration-300">
        <ProfileHeader onAddMedication={() => setIsWizardOpen(true)} />
        <WeeklyCarousel selectedDate={selectedDate} onDateSelect={setSelectedDate} />
        <MedicationList selectedDate={selectedDate} onStatsChange={handleStatsChange} />

        {/* Floating Action Button (Acima da Floating Pill Nav) */}
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-full max-w-md flex justify-end px-6 z-30 pointer-events-none">
          <button
            type="button"
            onClick={() => setIsWizardOpen(true)}
            aria-label="Novo medicamento"
            className="w-14 h-14 bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] rounded-full shadow-[0_12px_28px_rgba(4,39,58,0.32)] flex items-center justify-center hover:bg-[#175C7A] hover:scale-105 active:scale-95 transition-all duration-300 pointer-events-auto cursor-pointer"
          >
            <Plus className="w-6 h-6" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 🖥️ MODO DESKTOP V2 — WORKSPACE 3 COLUNAS + KPIS (md:)        */}
      {/* ============================================================ */}
      <div className="hidden md:flex flex-col gap-6 w-full pt-4 animate-in fade-in duration-300">
        {/* Hero Banner Desktop com 3 KPIs Circulares (Figma Desktop V2) */}
        <div className="bg-[#04273A] rounded-[30px] p-6 lg:p-8 text-white shadow-[0_20px_50px_rgba(4,39,58,0.16)] relative overflow-hidden flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6">
          <div className="relative z-10 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#CBE6EB] text-[11px] font-bold uppercase tracking-wider mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Painel de Cuidados Diários</span>
            </div>

            <h1 className="text-2xl lg:text-[28px] font-black tracking-tight text-white capitalize leading-tight">
              Agenda de {formattedDateHeader}
            </h1>

            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Acompanhamento em tempo real para{' '}
              <strong className="text-[#CBE6EB] font-bold">{activePatient?.name || 'seu paciente'}</strong>.
            </p>
          </div>

          {/* 3 KPIs Circulares + CTA */}
          <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-2.5 pl-2.5 pr-4 py-2 rounded-full bg-white/10 border border-white/10 backdrop-blur-md">
              <div className="w-9 h-9 rounded-full bg-[#CBE6EB] text-[#04273A] flex items-center justify-center shrink-0">
                <Pill className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-black text-white block leading-none">
                  {dailyStats.completed}/{dailyStats.total}
                </span>
                <span className="text-[10px] font-semibold text-[#CBE6EB] block mt-0.5">Doses Hoje</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pl-2.5 pr-4 py-2 rounded-full bg-white/10 border border-white/10 backdrop-blur-md">
              <div className="w-9 h-9 rounded-full bg-[#CBE6EB] text-[#04273A] flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-black text-white block leading-none">{adherencePercent}%</span>
                <span className="text-[10px] font-semibold text-[#CBE6EB] block mt-0.5">Adesão Dia</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pl-2.5 pr-4 py-2 rounded-full bg-white/10 border border-white/10 backdrop-blur-md">
              <div className="w-9 h-9 rounded-full bg-[#CBE6EB] text-[#04273A] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-black text-white block leading-none">
                  {dailyStats.nextTime || 'Em dia'}
                </span>
                <span className="text-[10px] font-semibold text-[#CBE6EB] block mt-0.5">Próxima</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsWizardOpen(true)}
              className="flex items-center gap-2 px-5 py-3.5 bg-[#CBE6EB] hover:bg-white text-[#04273A] font-extrabold text-sm rounded-full shadow-lg shadow-black/20 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.8} />
              <span>Novo Medicamento</span>
            </button>
          </div>

          <div className="absolute -top-16 -right-16 w-80 h-80 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* Workspace 3 Colunas (Figma Desktop V2: 3 / 6 / 3) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Coluna Esquerda (3/12): Calendário & Paciente Ativo */}
          <div className="lg:col-span-3 flex flex-col gap-5 sticky top-28">
            <div className="bg-white dark:bg-slate-900 p-3 rounded-[26px] shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none border border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-1 px-3 pt-2">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Seleção de Data
                </span>
              </div>
              <WeeklyCarousel selectedDate={selectedDate} onDateSelect={setSelectedDate} />
            </div>

            {activePatient && (
              <div className="bg-white dark:bg-slate-900 p-5 rounded-[26px] shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none border border-slate-100 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-3">
                  Paciente Ativo
                </span>
                <div className="flex items-center gap-3 mb-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-[#CBE6EB] dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB] flex items-center justify-center font-black text-base shrink-0">
                    {activePatient.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-[#04273A] dark:text-white leading-snug truncate">
                      {activePatient.name}
                    </h3>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 block truncate">
                      Cuidador: {user?.name?.split(' ')[0] || 'Admin'}
                    </span>
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 dark:text-slate-500">Status hoje</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {dailyStats.completed} de {dailyStats.total} doses
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Coluna Central (6/12): Linha do Tempo e Prescrições do Dia */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 p-6 rounded-[28px] shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#CBE6EB]/55 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB] flex items-center justify-center">
                  <Pill className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-extrabold text-[#04273A] dark:text-white tracking-tight">
                  Prescrições do Dia
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium hidden xl:inline">
                Clique no card para editar
              </span>
            </div>

            <MedicationList selectedDate={selectedDate} onStatsChange={handleStatsChange} />
          </div>

          {/* Coluna Direita (3/12): Próxima Consulta + Relatório Clínico PDF */}
          <div className="lg:col-span-3 flex flex-col gap-5 sticky top-28">
            {/* Card Próxima Consulta */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-[26px] shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none border border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-[10px] font-bold text-[#175C7A] dark:text-[#CBE6EB] uppercase tracking-wider mb-3">
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Próxima Consulta</span>
              </div>

              {nextAppointment ? (
                <div className="space-y-2">
                  <h3 className="text-base font-extrabold text-[#04273A] dark:text-white leading-snug">
                    {nextAppointment.specialty}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {new Date(nextAppointment.date).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                    })}{' '}
                    • {nextAppointment.time}
                  </p>
                  {nextAppointment.doctorName && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      Dr(a). {nextAppointment.doctorName}
                    </p>
                  )}
                  {nextAppointment.location && (
                    <p className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1.5 truncate pt-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{nextAppointment.location}</span>
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
                  Nenhuma consulta agendada no momento. Acesse a aba Consultas para programar.
                </p>
              )}
            </div>

            {/* Card Relatório Clínico PDF */}
            <div className="bg-[#04273A] p-5 rounded-[26px] text-white shadow-lg shadow-[#04273A]/15 space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-bold text-[#CBE6EB] uppercase tracking-wider">
                <FileText className="w-3.5 h-3.5" />
                <span>Relatório Clínico</span>
              </div>
              <h3 className="text-sm font-extrabold text-white leading-snug">
                Leve o histórico completo em PDF para a consulta médica
              </h3>
              <button
                type="button"
                onClick={handleOpenReport}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#CBE6EB] hover:bg-white text-[#04273A] font-extrabold text-xs transition-all active:scale-95 cursor-pointer"
              >
                <span>Gerar PDF</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Wizard de Adicionar Medicamento */}
      {isWizardOpen && <AddMedicationWizard onClose={() => setIsWizardOpen(false)} />}

      {/* Modal de Relatório Médico */}
      {isReportModalOpen && activePatient && (
        <MedicalReportModal
          patientId={activePatient.id}
          patientName={activePatient.name}
          onClose={() => setIsReportModalOpen(false)}
        />
      )}
    </div>
  );
}

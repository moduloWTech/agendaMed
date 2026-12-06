import { useState, useEffect, useCallback } from 'react';
import { Plus, Stethoscope, Clock, ArrowUpRight, MapPin, Bell, Pencil } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { useRealtimeSync } from '../services/supabase';
import { AddAppointmentModal } from '../components/appointments/AddAppointmentModal';

interface Appointment {
  id: string;
  specialty: string;
  doctorName?: string;
  date: string;
  time: string;
  location?: string;
  notes?: string;
  alertEnabled: boolean;
  alertHoursBefore: number;
  intensiveAlerts: boolean;
}

export function AppointmentsScreen() {
  const { activePatient } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [focusedAppointmentId, setFocusedAppointmentId] = useState<string | null>(null);

  const fetchAppointments = useCallback(
    async (silent = false) => {
      if (!activePatient) return;
      try {
        if (!silent) setIsLoading(true);
        const data = await api.get(`/api/patients/${activePatient.id}/appointments`);
        setAppointments(data || []);
      } catch (error) {
        console.error('Erro ao buscar consultas', error);
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [activePatient]
  );

  useEffect(() => {
    void fetchAppointments(false);
  }, [fetchAppointments]);

  const syncAppointmentsSilently = useCallback(() => {
    void fetchAppointments(true);
  }, [fetchAppointments]);

  useRealtimeSync(['Appointment'], syncAppointmentsSilently);

  const activeDesktopAppointment =
    appointments.find((a) => a.id === focusedAppointmentId) || appointments[0] || null;

  return (
    <div className="w-full">
      {/* ============================================================ */}
      {/* 📱 MODO MOBILE V2 — LEVE E AREJADO (< md)                    */}
      {/* ============================================================ */}
      <div className="flex flex-col w-full min-h-screen bg-[#F4F7FA] dark:bg-slate-950 pb-28 relative md:hidden animate-in fade-in duration-300">
        <header className="w-full px-6 pt-6 pb-4 flex items-center justify-between gap-3 sticky top-0 z-20 bg-[#F4F7FA]/90 dark:bg-slate-950/90 backdrop-blur-md">
          <div>
            <p className="text-[11px] font-bold text-[#175C7A] dark:text-[#CBE6EB] uppercase tracking-widest">
              Agenda Médica
            </p>
            <h1 className="text-2xl font-black text-[#04273A] dark:text-white tracking-tight">
              Consultas
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            aria-label="Nova consulta"
            className="h-11 px-4 rounded-2xl bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] font-bold text-xs flex items-center gap-1.5 shadow-md shadow-[#04273A]/15 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            <span>Nova</span>
          </button>
        </header>

        <div className="w-full max-w-md mx-auto px-6 pt-2 z-10 flex-1">
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Próximos Agendamentos
            </h2>
            <span className="text-xs font-bold text-[#175C7A] dark:text-[#CBE6EB]">
              {appointments.length} {appointments.length === 1 ? 'compromisso' : 'compromissos'}
            </span>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 opacity-60">
              <div className="w-10 h-10 border-4 border-[#04273A]/20 border-t-[#04273A] dark:border-t-[#CBE6EB] rounded-full animate-spin mb-4" />
              <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Carregando consultas...</p>
            </div>
          ) : appointments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 px-6 text-center bg-white dark:bg-slate-900 rounded-[28px] shadow-[0_8px_28px_rgba(4,39,58,0.04)] dark:shadow-none border border-slate-100 dark:border-slate-800">
              <div className="w-16 h-16 bg-[#CBE6EB]/45 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 text-[#04273A] dark:text-[#CBE6EB]">
                <Stethoscope className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-extrabold text-[#04273A] dark:text-white mb-1.5">
                Nenhuma consulta agendada
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-5">
                Todas as consultas e exames marcados para {activePatient?.name || 'seu familiar'} aparecerão aqui.
              </p>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="px-6 py-3 rounded-full bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] font-bold text-xs shadow-md active:scale-95 transition-all cursor-pointer"
              >
                + Agendar consulta
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              {appointments.map((apt) => {
                const aptDate = new Date(apt.date);
                const day = aptDate.getDate().toString().padStart(2, '0');
                const month = aptDate.toLocaleString('pt-BR', { month: 'short' }).replace('.', '');
                const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);

                return (
                  <div
                    key={apt.id}
                    onClick={() => setEditingAppointment(apt)}
                    className="bg-white dark:bg-slate-900 rounded-[26px] p-4 shadow-[0_8px_28px_rgba(4,39,58,0.045)] dark:shadow-none border border-slate-100/80 dark:border-slate-800 flex items-center gap-4 hover:shadow-md transition-all cursor-pointer active:scale-[0.99]"
                  >
                    <div className="w-14 h-16 rounded-2xl bg-[#CBE6EB]/50 dark:bg-slate-800 flex flex-col items-center justify-center shrink-0">
                      <span className="text-xl font-black text-[#04273A] dark:text-[#CBE6EB] leading-none">{day}</span>
                      <span className="text-[11px] font-bold text-[#175C7A] dark:text-slate-300 uppercase mt-1">
                        {capitalizedMonth}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-extrabold text-[#04273A] dark:text-white truncate">
                        {apt.specialty}
                      </h3>
                      {apt.doctorName && (
                        <p className="text-slate-500 dark:text-slate-400 font-medium text-xs truncate mt-0.5">
                          Dr(a). {apt.doctorName}
                        </p>
                      )}

                      <div className="flex items-center gap-2.5 mt-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#175C7A] dark:text-[#CBE6EB] bg-[#F4F7FA] dark:bg-slate-800 px-2.5 py-0.5 rounded-full">
                          <Clock className="w-3.5 h-3.5" />
                          {apt.time}
                        </span>
                        {apt.intensiveAlerts && (
                          <span className="px-2.5 py-0.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-full text-[10px] font-bold uppercase tracking-wider">
                            Alerta Intensivo
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="w-10 h-10 rounded-full bg-[#CBE6EB]/55 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB] flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-4 h-4" strokeWidth={2.4} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* 🖥️ MODO DESKTOP V2 — MASTER-DETAIL (Visível a partir de md:) */}
      {/* ============================================================ */}
      <div className="hidden md:flex flex-col gap-7 w-full pt-4 animate-in fade-in duration-300">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white dark:bg-slate-900 rounded-[28px] border border-slate-100 dark:border-slate-800">
            <div className="w-10 h-10 border-4 border-[#04273A]/20 border-t-[#04273A] dark:border-t-[#CBE6EB] rounded-full animate-spin mb-4" />
            <p className="text-slate-500 dark:text-slate-400 font-medium">Carregando consultas...</p>
          </div>
        ) : appointments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center bg-white dark:bg-slate-900 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none">
            <div className="w-18 h-18 bg-[#CBE6EB]/45 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 text-[#04273A] dark:text-[#CBE6EB]">
              <Stethoscope className="w-9 h-9" />
            </div>
            <h3 className="text-xl font-extrabold text-[#04273A] dark:text-white mb-2">Nenhuma consulta agendada</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm max-w-md mb-6">
              Todas as consultas com médicos, exames laboratoriais e retornos de {activePatient?.name || 'seu familiar'} aparecerão organizados aqui.
            </p>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="px-6 py-3.5 bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] font-extrabold text-sm rounded-full shadow-md hover:bg-[#175C7A] transition-all cursor-pointer"
            >
              + Agendar a Primeira Consulta
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Master List (Left 5/12) */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="flex items-center justify-between px-1 mb-1">
                <div>
                  <span className="text-[11px] font-bold text-[#175C7A] dark:text-[#CBE6EB] uppercase tracking-widest block">
                    Agenda Médica
                  </span>
                  <h1 className="text-2xl font-black text-[#04273A] dark:text-white tracking-tight">
                    Consultas & Exames ({appointments.length})
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-[#04273A] dark:bg-[#CBE6EB] hover:bg-[#175C7A] text-white dark:text-[#04273A] font-extrabold text-xs rounded-full shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" strokeWidth={2.6} />
                  <span>Agendar</span>
                </button>
              </div>

              <div className="flex flex-col gap-3.5">
                {appointments.map((apt) => {
                  const aptDate = new Date(apt.date);
                  const day = aptDate.getDate().toString().padStart(2, '0');
                  const month = aptDate.toLocaleString('pt-BR', { month: 'short' }).replace('.', '');
                  const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);
                  const isFocused = activeDesktopAppointment?.id === apt.id;

                  return (
                    <button
                      key={apt.id}
                      type="button"
                      onClick={() => setFocusedAppointmentId(apt.id)}
                      className={`w-full text-left bg-white dark:bg-slate-900 rounded-[26px] p-4 flex items-center gap-4 transition-all cursor-pointer ${
                        isFocused
                          ? 'ring-2 ring-[#04273A] dark:ring-[#CBE6EB] shadow-[0_12px_32px_rgba(4,39,58,0.09)]'
                          : 'border border-slate-100 dark:border-slate-800 shadow-[0_6px_22px_rgba(4,39,58,0.035)] hover:shadow-md'
                      }`}
                    >
                      <div
                        className={`w-14 h-15 rounded-2xl flex flex-col items-center justify-center shrink-0 transition-colors ${
                          isFocused
                            ? 'bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A]'
                            : 'bg-[#CBE6EB]/55 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB]'
                        }`}
                      >
                        <span className="text-xl font-black leading-none">{day}</span>
                        <span
                          className={`text-[10px] font-bold uppercase mt-1 ${
                            isFocused ? 'text-[#CBE6EB] dark:text-[#04273A]/75' : 'text-[#175C7A] dark:text-slate-300'
                          }`}
                        >
                          {capitalizedMonth}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="text-base font-extrabold text-[#04273A] dark:text-white truncate">
                          {apt.specialty}
                        </h3>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {apt.doctorName ? `Dr(a). ${apt.doctorName} • ` : ''}
                          {apt.time}
                        </p>
                      </div>

                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isFocused
                            ? 'bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A]'
                            : 'bg-[#CBE6EB]/55 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB]'
                        }`}
                      >
                        <ArrowUpRight className="w-4 h-4" strokeWidth={2.4} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Detail Panel (Right 7/12) */}
            {activeDesktopAppointment && (
              <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-[32px] p-8 shadow-[0_14px_40px_rgba(4,39,58,0.06)] dark:shadow-none border border-slate-100 dark:border-slate-800 sticky top-28 space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold text-[#175C7A] dark:text-[#CBE6EB] uppercase tracking-widest block mb-1.5">
                      Detalhes da Consulta Selecionada
                    </span>
                    <h2 className="text-2xl lg:text-3xl font-black text-[#04273A] dark:text-white tracking-tight">
                      {activeDesktopAppointment.specialty}
                    </h2>
                    {activeDesktopAppointment.doctorName && (
                      <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-1">
                        Dr(a). {activeDesktopAppointment.doctorName}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingAppointment(activeDesktopAppointment)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F4F7FA] dark:bg-slate-800 hover:bg-[#CBE6EB]/60 text-[#04273A] dark:text-[#CBE6EB] font-bold text-xs transition-colors cursor-pointer shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Editar Consulta</span>
                  </button>
                </div>

                {/* Info Pills */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F4F7FA] dark:bg-slate-800 text-xs font-bold text-[#04273A] dark:text-slate-200 capitalize">
                    <Clock className="w-4 h-4 text-[#175C7A] dark:text-[#CBE6EB]" />
                    {new Date(activeDesktopAppointment.date).toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}{' '}
                    • {activeDesktopAppointment.time}
                  </span>

                  {activeDesktopAppointment.location && (
                    <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F4F7FA] dark:bg-slate-800 text-xs font-bold text-[#04273A] dark:text-slate-200">
                      <MapPin className="w-4 h-4 text-[#175C7A] dark:text-[#CBE6EB]" />
                      {activeDesktopAppointment.location}
                    </span>
                  )}
                </div>

                {/* Preparation & Notes */}
                <div className="rounded-2xl bg-[#F4F7FA] dark:bg-slate-800/70 p-5 space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                    Preparo e Observações
                  </span>
                  <p className="text-sm text-[#04273A] dark:text-slate-200 leading-relaxed">
                    {activeDesktopAppointment.notes ||
                      'Nenhuma observação cadastrada. Clique em "Editar Consulta" para adicionar exames ou instruções de preparo.'}
                  </p>
                </div>

                {/* Alert Status Banner */}
                <div
                  className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full text-xs font-bold ${
                    activeDesktopAppointment.intensiveAlerts
                      ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                      : 'bg-[#CBE6EB]/45 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB]'
                  }`}
                >
                  <Bell className="w-4 h-4 shrink-0" />
                  <span>
                    {activeDesktopAppointment.intensiveAlerts
                      ? 'Alerta Intensivo ativado — lembretes reforçados para toda a família'
                      : `Alerta padrão configurado (${activeDesktopAppointment.alertHoursBefore || 2}h antes)`}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {(isAddModalOpen || editingAppointment) && (
        <AddAppointmentModal
          appointment={editingAppointment}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingAppointment(null);
          }}
          onSaved={() => {
            setIsAddModalOpen(false);
            setEditingAppointment(null);
            fetchAppointments();
          }}
        />
      )}
    </div>
  );
}

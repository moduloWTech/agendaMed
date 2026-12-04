import { useMemo, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface WeeklyCarouselProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
}

export function WeeklyCarousel({ selectedDate, onDateSelect }: WeeklyCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll para o dia selecionado ao carregar ou mudar o mês
  useEffect(() => {
    if (scrollRef.current) {
      const selectedEl = scrollRef.current.querySelector('[data-selected="true"]');
      if (selectedEl) {
        selectedEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [selectedDate]);

  // Gera os dias do mês baseado no selectedDate
  const days = useMemo(() => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const result = [];
    const today = new Date();

    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month, i);
      const isToday =
        date.getDate() === today.getDate() &&
        date.getMonth() === today.getMonth() &&
        date.getFullYear() === today.getFullYear();

      const dayName = date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
      const capitalizedDayName = dayName.charAt(0).toUpperCase() + dayName.slice(1);

      result.push({
        date,
        dayNumber: i.toString().padStart(2, '0'),
        dayName: capitalizedDayName,
        isToday,
        isSelected: date.getDate() === selectedDate.getDate(),
      });
    }
    return result;
  }, [selectedDate]);

  const handlePrevMonth = () => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() - 1);
    onDateSelect(newDate);
  };

  const handleNextMonth = () => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + 1);
    onDateSelect(newDate);
  };

  const monthName = selectedDate.toLocaleDateString('pt-BR', { month: 'long' });
  const capitalizedMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1);

  return (
    <div className="w-full px-6 py-3">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-slate-400 dark:text-slate-500 font-bold text-[11px] uppercase tracking-widest mb-0.5">
            Selecione o Dia
          </p>
          <div className="flex items-baseline gap-1.5">
            <h2 className="text-2xl font-black text-[#04273A] dark:text-white tracking-tight">
              {capitalizedMonth}
            </h2>
            <span className="text-base font-bold text-slate-400 dark:text-slate-500">
              {selectedDate.getFullYear()}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Mês anterior"
            className="w-10 h-10 rounded-2xl bg-white dark:bg-slate-900 shadow-[0_4px_14px_rgba(4,39,58,0.05)] dark:shadow-none border border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#04273A] dark:hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Próximo mês"
            className="w-10 h-10 rounded-2xl bg-white dark:bg-slate-900 shadow-[0_4px_14px_rgba(4,39,58,0.05)] dark:shadow-none border border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#04273A] dark:hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Vertical-Pill Day Strip (High-contrast active day) */}
      <div ref={scrollRef} className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-hide snap-x">
        {days.map((day, idx) => (
          <button
            key={idx}
            type="button"
            data-selected={day.isSelected}
            onClick={() => onDateSelect(day.date)}
            className={`flex flex-col items-center justify-center min-w-[58px] h-[78px] rounded-[22px] transition-all duration-300 snap-center shrink-0 cursor-pointer ${
              day.isSelected
                ? 'bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] shadow-lg shadow-[#04273A]/20 scale-[1.03]'
                : day.isToday
                  ? 'bg-[#CBE6EB]/55 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB]'
                  : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:bg-white/80 dark:hover:bg-slate-800 shadow-[0_2px_10px_rgba(4,39,58,0.03)] dark:shadow-none'
            }`}
          >
            <span
              className={`text-[11px] font-bold uppercase tracking-wide ${
                day.isSelected
                  ? 'text-[#CBE6EB] dark:text-[#04273A]/75'
                  : day.isToday
                    ? 'text-[#175C7A] dark:text-[#CBE6EB]'
                    : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {day.dayName}
            </span>
            <span
              className={`text-lg font-black mt-1 leading-none ${
                day.isSelected
                  ? 'text-white dark:text-[#04273A]'
                  : day.isToday
                    ? 'text-[#04273A] dark:text-white'
                    : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              {day.dayNumber}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

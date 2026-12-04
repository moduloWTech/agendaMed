import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock, Check, X, FileText } from 'lucide-react';
import { RecommendationsModal } from './RecommendationsModal';

interface MedicationCardProps {
  time: string;
  name: string;
  dosage: string;
  instructions?: string;
  frequency?: string;
  photoUrl?: string;
  status: 'pending' | 'completed' | 'late';
  onCheck?: () => void;
  onCardClick?: () => void;
}

export function MedicationCard({
  time,
  name,
  dosage,
  instructions,
  frequency,
  photoUrl,
  status,
  onCheck,
  onCardClick,
}: MedicationCardProps) {
  const [isPhotoOpen, setIsPhotoOpen] = useState(false);
  const [isRecommendationsOpen, setIsRecommendationsOpen] = useState(false);
  const isCompleted = status === 'completed';
  const isLate = status === 'late';

  const formatFrequency = (freq?: string) => {
    if (!freq) return '';
    if (freq === '8h') return 'De 8 em 8 horas';
    if (freq === '12h') return 'De 12 em 12 horas';
    if (freq === 'daily') return '1 vez ao dia';
    if (freq === 'manual') return 'Horários manuais';
    return 'Uso único';
  };

  const handlePhotoClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPhotoOpen(true);
  };

  return (
    <>
      <div className="flex gap-3.5 items-stretch relative w-full mb-4">
        {/* Linha do Tempo Visual */}
        <div className="flex flex-col items-center pt-1 shrink-0">
          <div
            className={`flex items-center justify-center rounded-2xl w-14 h-12 font-extrabold text-sm tracking-tight transition-colors ${
              isCompleted
                ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/25'
                : isLate
                  ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                  : 'bg-[#CBE6EB]/55 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB]'
            }`}
          >
            {time}
          </div>
          <div className="w-[2px] flex-1 bg-slate-200/80 dark:bg-slate-800 my-1.5 rounded-full" />
        </div>

        {/* Card do Medicamento — Superfície limpa sem bordas pesadas */}
        <div
          onClick={onCardClick}
          className={`flex-1 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-[26px] flex items-center justify-between gap-3 shadow-[0_8px_28px_rgba(4,39,58,0.045)] dark:shadow-none transition-all duration-300 ${
            onCardClick ? 'cursor-pointer hover:shadow-[0_12px_32px_rgba(4,39,58,0.08)]' : ''
          } ${
            isCompleted
              ? 'opacity-65'
              : isLate
                ? 'ring-1 ring-rose-200 dark:ring-rose-900/60'
                : 'border border-slate-100/80 dark:border-slate-800'
          }`}
        >
          <div className="flex gap-3 sm:gap-3.5 items-center min-w-0">
            {photoUrl && (
              <div
                className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl overflow-hidden shrink-0 cursor-pointer bg-slate-100 dark:bg-slate-800 hover:opacity-90 transition-opacity"
                onClick={handlePhotoClick}
              >
                <img src={photoUrl} alt={name} className="w-full h-full object-cover" />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <h3
                  className={`text-base sm:text-lg font-extrabold tracking-tight leading-snug ${
                    isCompleted
                      ? 'text-slate-400 dark:text-slate-500 line-through'
                      : 'text-[#04273A] dark:text-white'
                  }`}
                >
                  {name}
                </h3>
                {dosage && (
                  <span className="text-[11px] font-bold bg-[#F4F7FA] dark:bg-slate-800 text-[#175C7A] dark:text-[#CBE6EB] px-2.5 py-0.5 rounded-full whitespace-nowrap">
                    {dosage}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 mt-1 flex-wrap">
                {frequency && (
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {formatFrequency(frequency)}
                  </span>
                )}
                {instructions && instructions.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsRecommendationsOpen(true);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#175C7A] dark:text-[#CBE6EB] bg-[#CBE6EB]/35 dark:bg-slate-800 hover:bg-[#CBE6EB]/60 px-2.5 py-0.5 rounded-full transition-colors cursor-pointer"
                  >
                    <FileText className="w-3 h-3" />
                    Recomendações
                  </button>
                )}
              </div>

              {isLate && (
                <p className="text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1 mt-1.5">
                  <Clock className="w-3.5 h-3.5" /> Atrasado
                </p>
              )}
            </div>
          </div>

          {/* Botão Circular de Check (Acento cirúrgico #04273A / #CBE6EB) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCheck?.();
            }}
            aria-label={isCompleted ? 'Desfazer medicação' : 'Confirmar medicação'}
            className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 active:scale-95 transition-all duration-300 cursor-pointer ${
              isCompleted
                ? 'bg-[#CBE6EB] dark:bg-emerald-500/20 text-[#04273A] dark:text-emerald-300 hover:bg-[#b8dce3]'
                : 'bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] hover:bg-[#175C7A] dark:hover:bg-white shadow-md shadow-[#04273A]/20'
            }`}
          >
            <Check className="w-5 h-5" strokeWidth={2.8} />
          </button>
        </div>
      </div>

      {/* Modal Fullscreen da Imagem */}
      {isPhotoOpen &&
        photoUrl &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={() => setIsPhotoOpen(false)}
          >
            <button
              type="button"
              className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors cursor-pointer"
              onClick={() => setIsPhotoOpen(false)}
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={photoUrl}
              alt={name}
              className="w-full max-w-lg max-h-[85vh] object-contain rounded-2xl shadow-2xl animate-in zoom-in-95 duration-300"
              onClick={(e) => e.stopPropagation()}
            />
          </div>,
          document.body
        )}

      {/* Modal de Recomendações */}
      <RecommendationsModal
        isOpen={isRecommendationsOpen}
        onClose={() => setIsRecommendationsOpen(false)}
        medicationName={name}
        dosage={dosage}
        instructions={instructions || ''}
      />
    </>
  );
}

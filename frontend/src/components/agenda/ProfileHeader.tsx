import { Sun, Moon, Plus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface ProfileHeaderProps {
  onAddMedication?: () => void;
}

export function ProfileHeader({ onAddMedication }: ProfileHeaderProps) {
  const { user, activePatient, updateUserPreferences } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'Cuidador';

  const toggleDarkMode = () => {
    updateUserPreferences({ darkMode: !user?.darkMode });
  };

  return (
    <header className="w-full px-6 pt-6 pb-2 flex items-center justify-between gap-3">
      {/* Avatar + Saudação Leve (estilo airy SmileMate) */}
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-12 h-12 rounded-2xl bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] flex items-center justify-center font-black text-lg shadow-sm shrink-0">
          {firstName.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold text-[#04273A] dark:text-white tracking-tight leading-tight truncate">
            Olá, {firstName}
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
            Cuidando de <span className="font-bold text-[#175C7A] dark:text-[#CBE6EB]">{activePatient?.name || 'sua família'}</span>
          </p>
        </div>
      </div>

      {/* Botões Quadrados/Arredondados Limpos à Direita */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={toggleDarkMode}
          aria-label="Alternar tema de cores"
          className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-200 shadow-[0_4px_16px_rgba(4,39,58,0.06)] dark:shadow-none border border-slate-100 dark:border-slate-800 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
        >
          {user?.darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
        </button>

        {onAddMedication && (
          <button
            type="button"
            onClick={onAddMedication}
            aria-label="Adicionar medicamento"
            className="w-11 h-11 rounded-2xl bg-[#CBE6EB] dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB] shadow-[0_4px_16px_rgba(4,39,58,0.06)] flex items-center justify-center active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-5 h-5" strokeWidth={2.5} />
          </button>
        )}
      </div>
    </header>
  );
}

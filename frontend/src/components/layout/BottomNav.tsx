import { CalendarHeart, FolderHeart, User, Stethoscope, Lock } from 'lucide-react';
import { usePwaUpdate } from '../../contexts/PwaUpdateContext';

interface BottomNavProps {
  currentTab?: 'agenda' | 'consultas' | 'cofre' | 'perfil';
  onChangeTab?: (tab: 'agenda' | 'consultas' | 'cofre' | 'perfil') => void;
  vaultLocked?: boolean;
}

export function BottomNav({ currentTab = 'agenda', onChangeTab, vaultLocked = false }: BottomNavProps) {
  const { needRefresh } = usePwaUpdate();

  const items = [
    { id: 'agenda', label: 'Agenda', icon: CalendarHeart, locked: false, hasBadge: false },
    { id: 'consultas', label: 'Consultas', icon: Stethoscope, locked: false, hasBadge: false },
    { id: 'cofre', label: 'Prontuário', icon: FolderHeart, locked: vaultLocked, hasBadge: false },
    { id: 'perfil', label: 'Perfil', icon: User, locked: false, hasBadge: needRefresh },
  ] as const;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[370px] z-40 pb-safe pointer-events-none">
      <nav
        aria-label="Navegação principal"
        className="pointer-events-auto flex items-center justify-between bg-[#04273A]/95 dark:bg-slate-900/95 backdrop-blur-xl px-2.5 py-2 rounded-full shadow-[0_16px_40px_rgba(4,39,58,0.34)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.6)] border border-white/10 dark:border-slate-700/80"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = !item.locked && currentTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab?.(item.id)}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              aria-disabled={item.locked || undefined}
              className={`relative flex items-center justify-center gap-2 h-12 rounded-full transition-all duration-300 cursor-pointer ${
                item.locked
                  ? 'w-12 bg-white/5 text-slate-400/50 opacity-55'
                  : isActive
                    ? 'bg-[#CBE6EB] text-[#04273A] px-4 shadow-md shadow-cyan-400/15'
                    : 'w-12 bg-white/8 hover:bg-white/15 text-slate-200/85'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.4 : 2} />
                {item.locked && (
                  <Lock className="w-3 h-3 text-slate-300 absolute -top-1.5 -right-2" />
                )}
                {item.hasBadge && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-[#04273A]" />
                )}
              </div>
              {isActive && (
                <span className="text-xs font-extrabold tracking-tight whitespace-nowrap animate-in fade-in duration-200">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

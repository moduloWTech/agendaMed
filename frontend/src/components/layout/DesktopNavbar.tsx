import { CalendarHeart, FolderHeart, User, Stethoscope, Sun, Moon, LogOut, CheckCircle, Lock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import logoImg from '../../assets/logo.png';

interface DesktopNavbarProps {
  currentTab: 'agenda' | 'consultas' | 'cofre' | 'perfil';
  onChangeTab?: (tab: 'agenda' | 'consultas' | 'cofre' | 'perfil') => void;
  vaultLocked?: boolean;
}

export function DesktopNavbar({ currentTab, onChangeTab, vaultLocked = false }: DesktopNavbarProps) {
  const { user, activePatient, logout, updateUserPreferences } = useAuth();

  const navItems = [
    { id: 'agenda', label: 'Agenda Diária', icon: CalendarHeart },
    { id: 'consultas', label: 'Consultas Médicas', icon: Stethoscope },
    { id: 'cofre', label: 'Prontuário & Cofre', icon: FolderHeart },
    { id: 'perfil', label: 'Equipe & Perfil', icon: User },
  ] as const;

  const toggleDarkMode = () => {
    updateUserPreferences({ darkMode: !user?.darkMode });
  };

  return (
    <header className="hidden md:block w-full bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800 sticky top-0 z-50 transition-colors">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
        {/* Lado Esquerdo: Logo & Paciente Ativo */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => onChangeTab?.('agenda')}>
            <div className="w-10 h-10 rounded-2xl bg-[#04273A] p-1.5 flex items-center justify-center shadow-md shadow-[#04273A]/15">
              <img src={logoImg} alt="AgendaMed" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-[#04273A] dark:text-white block leading-none">
                AgendaMed
              </span>
              <span className="text-[10px] font-bold text-[#175C7A] dark:text-[#CBE6EB] uppercase tracking-wider block mt-0.5">
                Gestão de Cuidados
              </span>
            </div>
          </div>

          {activePatient && (
            <div className="hidden lg:flex items-center gap-2.5 pl-6 border-l border-slate-200/80 dark:border-slate-800">
              <div className="w-9 h-9 rounded-full bg-[#CBE6EB]/60 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB] flex items-center justify-center font-extrabold text-xs">
                {activePatient.name.charAt(0).toUpperCase()}
              </div>
              <div className="text-left">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block leading-none">
                  Paciente Ativo
                </span>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block truncate max-w-[160px] mt-0.5">
                  {activePatient.name}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Centro: Navegação Desktop em Cápsula */}
        <nav className="flex items-center gap-1.5 bg-[#F4F7FA] dark:bg-slate-800/80 p-1.5 rounded-full border border-slate-200/60 dark:border-slate-700/50">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            const isLocked = item.id === 'cofre' && vaultLocked;
            return (
              <button
                key={item.id}
                onClick={() => onChangeTab?.(item.id)}
                aria-disabled={isLocked || undefined}
                title={isLocked ? 'Disponível no plano Família' : undefined}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  isLocked
                    ? 'text-slate-400 dark:text-slate-600 opacity-55 cursor-not-allowed'
                    : isActive
                      ? 'bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#04273A] dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-700/50'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    isLocked
                      ? 'text-slate-400 dark:text-slate-600'
                      : isActive
                        ? 'text-[#CBE6EB] dark:text-[#04273A]'
                        : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span>{item.label}</span>
                {isLocked && <Lock className="w-3 h-3 text-slate-400 dark:text-slate-500" />}
              </button>
            );
          })}
        </nav>

        {/* Lado Direito: Ações de Usuário & Dark Mode */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleDarkMode}
            title={user?.darkMode ? 'Modo Claro' : 'Modo Escuro'}
            aria-label="Alternar tema de cores"
            className="w-10 h-10 rounded-2xl bg-[#F4F7FA] dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-[#CBE6EB]/50 dark:hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            {user?.darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="flex items-center gap-3 pl-3 border-l border-slate-200/80 dark:border-slate-800">
            <div className="text-right hidden xl:block">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block leading-tight">
                {user?.name || user?.email || 'Cuidador'}
              </span>
              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1 justify-end mt-0.5">
                <CheckCircle className="w-3 h-3" /> {user?.role === 'ADMIN' ? 'Administrador' : 'Cuidador'}
              </span>
            </div>

            <div className="w-10 h-10 rounded-2xl bg-[#04273A] dark:bg-slate-700 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>

            <button
              onClick={logout}
              title="Sair da Conta"
              aria-label="Sair da Conta"
              className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center justify-center transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

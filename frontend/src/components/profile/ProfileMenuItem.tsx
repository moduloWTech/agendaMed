import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface ProfileMenuItemProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  onClick?: () => void;
  danger?: boolean;
  showBadge?: boolean;
}

export function ProfileMenuItem({
  icon,
  title,
  subtitle,
  onClick,
  danger = false,
  showBadge = false,
}: ProfileMenuItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-[22px] mb-2.5 shadow-[0_6px_22px_rgba(4,39,58,0.035)] dark:shadow-none border border-slate-100/80 dark:border-slate-800 transition-all hover:shadow-[0_10px_28px_rgba(4,39,58,0.07)] active:scale-[0.99] cursor-pointer ${
        danger ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
            danger
              ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400'
              : 'bg-[#CBE6EB]/45 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB]'
          }`}
        >
          {icon}
        </div>
        <div className="flex flex-col items-start text-left min-w-0">
          <span
            className={`font-bold text-sm flex items-center gap-2 ${
              danger ? 'text-rose-600 dark:text-rose-400' : 'text-[#04273A] dark:text-white'
            }`}
          >
            {title}
            {showBadge && <span className="flex w-2 h-2 rounded-full bg-rose-500" />}
          </span>
          {subtitle && (
            <span className="text-xs text-slate-400 dark:text-slate-400 mt-0.5 line-clamp-1">{subtitle}</span>
          )}
        </div>
      </div>
      {!danger && (
        <span className="w-8 h-8 rounded-full bg-[#F4F7FA] dark:bg-slate-800 text-slate-400 dark:text-slate-400 flex items-center justify-center shrink-0 ml-2">
          <ArrowUpRight className="w-4 h-4" strokeWidth={2.2} />
        </span>
      )}
    </button>
  );
}

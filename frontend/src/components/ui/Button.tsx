import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'success' | 'alert' | 'outline';
  fullWidth?: boolean;
}

export function Button({
  children,
  variant = 'primary',
  fullWidth = false,
  className = '',
  ...props
}: ButtonProps) {
  const baseStyles =
    'min-h-[52px] rounded-full font-bold text-base transition-all duration-300 flex items-center justify-center px-7 py-3 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

  const variants = {
    primary:
      'bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] hover:bg-[#175C7A] dark:hover:bg-white active:scale-[0.98] shadow-lg shadow-[#04273A]/20',
    success:
      'bg-[var(--color-success)] text-white hover:opacity-90 active:scale-[0.98] shadow-lg shadow-[var(--color-success)]/20',
    alert:
      'bg-[var(--color-alert)] text-white hover:opacity-90 active:scale-[0.98] shadow-lg shadow-[var(--color-alert)]/20',
    outline:
      'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[#04273A] dark:text-slate-200 hover:bg-[#F4F7FA] dark:hover:bg-slate-800 active:scale-[0.98]',
  };

  const widthStyle = fullWidth ? 'w-full' : 'w-auto';

  return (
    <button className={`${baseStyles} ${variants[variant]} ${widthStyle} ${className}`} {...props}>
      {children}
    </button>
  );
}

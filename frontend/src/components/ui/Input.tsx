import React, { forwardRef, useId } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  rightElement?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, rightElement, className = '', id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-slate-700 dark:text-slate-300 font-bold text-xs uppercase tracking-wide ml-1"
          >
            {label}
          </label>
        )}
        <div className="relative w-full flex items-center">
          <input
            id={inputId}
            ref={ref}
            className={`
              w-full min-h-[52px] px-4 py-3 bg-[#F4F7FA] dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 text-sm font-medium
              border rounded-2xl transition-all duration-200
              focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-[#CBE6EB]/60 dark:focus:ring-cyan-500/20 placeholder:text-slate-400 dark:placeholder:text-slate-500
              ${error ? 'border-[var(--color-alert)]' : 'border-transparent focus:border-[#04273A] dark:focus:border-[#CBE6EB] hover:border-slate-200 dark:hover:border-slate-700'}
              ${rightElement ? 'pr-12' : ''}
              ${className}
            `}
            {...props}
          />
          {rightElement && (
            <div className="absolute right-3 flex items-center justify-center">{rightElement}</div>
          )}
        </div>
        {error && (
          <span className="text-[var(--color-alert)] text-xs ml-1 mt-0.5 font-semibold">{error}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

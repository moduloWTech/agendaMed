import { useRef } from 'react';

interface TimeInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function TimeInput({ label, value, onChange, className }: TimeInputProps) {
  const minuteInput = useRef<HTMLInputElement>(null);
  const [hour, minute = ''] = value.split(':');
  const segmentStyle = 'w-9 min-w-0 rounded-md bg-transparent text-center tabular-nums text-inherit outline-none placeholder:text-gray-500 dark:placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-current';

  return (
    <div role="group" aria-label={label} className={`flex min-w-0 items-center justify-center gap-1.5 ${className ?? ''}`}>
      <input
        aria-label={`${label} — hora`}
        inputMode="numeric"
        placeholder="HH"
        className={segmentStyle}
        value={hour}
        onFocus={(event) => event.currentTarget.select()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && hour.length > 0 && Number(hour) <= 23) {
            event.preventDefault();
            minuteInput.current?.focus();
          }
        }}
        onChange={(event) => {
          const digits = event.currentTarget.value.replace(/\D/g, '').slice(0, 4);
          const nextHour = digits.slice(0, 2);
          onChange(`${nextHour}:${digits.length > 2 ? digits.slice(2) : minute}`);
          if (nextHour.length === 2 && Number(nextHour) <= 23) minuteInput.current?.focus();
        }}
      />
      <span aria-hidden="true">:</span>
      <input
        ref={minuteInput}
        aria-label={`${label} — minutos`}
        inputMode="numeric"
        placeholder="00"
        className={segmentStyle}
        value={minute}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => onChange(`${hour}:${event.currentTarget.value.replace(/\D/g, '').slice(0, 2)}`)}
      />
    </div>
  );
}

interface LgpdConsentCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}

export function LgpdConsentCheckbox({
  checked,
  onChange,
  id = 'lgpd-consent-checkbox',
}: LgpdConsentCheckboxProps) {
  return (
    <label
      htmlFor={id}
      className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer select-none text-left"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 shrink-0"
      />
      <span className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
        Li e concordo com os{' '}
        <a
          href="/termos"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-teal-700 underline hover:text-teal-800"
          onClick={(e) => e.stopPropagation()}
        >
          Termos de Uso
        </a>{' '}
        e a{' '}
        <a
          href="/privacidade"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-teal-700 underline hover:text-teal-800"
          onClick={(e) => e.stopPropagation()}
        >
          Política de Privacidade
        </a>
        , e autorizo o tratamento de <strong>dados sensíveis de saúde</strong> para organização de medicamentos,
        consultas e documentos no AgendaMed (LGPD, Art. 11).
      </span>
    </label>
  );
}

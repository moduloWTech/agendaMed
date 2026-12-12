import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Button } from '../ui/Button';
import { LgpdConsentCheckbox } from './LgpdConsentCheckbox';

interface LgpdConsentModalProps {
  onAccept: () => Promise<void>;
  onLogout: () => void;
}

export function LgpdConsentModal({ onAccept, onLogout }: LgpdConsentModalProps) {
  const [accepted, setAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    if (!accepted) {
      setError('Marque a caixa acima para confirmar seu consentimento e continuar.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await onAccept();
    } catch (err: any) {
      setError(err?.message || 'Não foi possível registrar seu consentimento. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lgpd-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Privacidade & LGPD</p>
            <h2 id="lgpd-modal-title" className="text-lg font-extrabold text-slate-900">
              Confirme seu consentimento
            </h2>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          Para proteger seus dados e atender à Lei Geral de Proteção de Dados (LGPD), precisamos do seu consentimento
          explícito para o tratamento de informações de saúde registradas no AgendaMed.
        </p>

        <LgpdConsentCheckbox
          id="lgpd-modal-checkbox"
          checked={accepted}
          onChange={(value) => {
            setAccepted(value);
            if (value) setError('');
          }}
        />

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-1">
          <Button type="button" onClick={handleConfirm} disabled={isSubmitting || !accepted} className="w-full">
            {isSubmitting ? 'Registrando...' : 'Confirmar e continuar'}
          </Button>
          <button
            type="button"
            onClick={onLogout}
            className="text-xs font-semibold text-slate-500 hover:text-slate-700 py-1.5"
          >
            Sair da conta
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { X, Fingerprint, ShieldAlert, FileText, ExternalLink } from 'lucide-react';
import { Toggle } from '../ui/Toggle';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

interface PrivacyModalProps {
  onClose: () => void;
  onRequestDeleteAccount?: () => void;
}

export function PrivacyModal({ onClose, onRequestDeleteAccount }: PrivacyModalProps) {
  const [biometricsEnabled, setBiometricsEnabled] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 animate-in fade-in duration-300">

      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Container */}
      <div className="relative w-full max-w-sm md:max-w-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-[32px] shadow-2xl p-6 sm:p-8 border border-white dark:border-slate-700 flex flex-col gap-6 animate-in zoom-in-95 duration-300">

        {/* Header */}
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-2xl font-bold text-[var(--color-primary)] dark:text-slate-100">Privacidade</h2>
          <button
            onClick={onClose}
            className="p-2 bg-gray-100 dark:bg-slate-800 rounded-full text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:gap-6 overflow-y-auto max-h-[65vh] md:max-h-[75vh] custom-scrollbar pb-2 pr-1">

          {/* Coluna Esquerda (Desktop): Alterar Senha + Segurança */}
          <div className="flex flex-col gap-5">
            {/* Seção: Alterar Senha */}
            <section className="flex flex-col gap-3">
              <h3 className="text-sm font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider px-1">Alterar Senha</h3>
              <Input
                type="password"
                placeholder="Senha atual"
              />
              <Input
                type="password"
                placeholder="Nova senha"
              />
              <Input
                type="password"
                placeholder="Confirmar nova senha"
              />
            </section>

            {/* Seção: Segurança Avançada */}
            <section className="flex flex-col gap-3">
              <h3 className="text-sm font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider px-1">Segurança</h3>

              <div className="flex items-center justify-between bg-white dark:bg-slate-800 p-4 rounded-[20px] shadow-sm border border-gray-100 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-500 dark:text-indigo-400 rounded-xl">
                    <Fingerprint className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-semibold text-gray-800 dark:text-slate-100">Acesso Biométrico</span>
                    <span className="text-[11px] text-gray-400 dark:text-slate-400">Face ID ou Digital</span>
                  </div>
                </div>
                <Toggle checked={biometricsEnabled} onChange={setBiometricsEnabled} />
              </div>
            </section>
          </div>

          {/* Coluna Direita (Desktop): Documentos Legais + Zona de Perigo */}
          <div className="flex flex-col gap-5">
            {/* Seção: Documentos Legais */}
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider px-1">
                Documentos Legais
              </h3>
              <a
                href="/privacidade"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between bg-white dark:bg-slate-800 p-3.5 rounded-[18px] shadow-sm border border-gray-100 dark:border-slate-700 hover:border-teal-500/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 rounded-xl">
                    <FileText className="w-4 h-4" />
                  </div>
                  <span className="font-semibold text-sm text-gray-800 dark:text-slate-100">
                    Política de Privacidade
                  </span>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 dark:text-slate-400" />
              </a>
              <a
                href="/termos"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between bg-white dark:bg-slate-800 p-3.5 rounded-[18px] shadow-sm border border-gray-100 dark:border-slate-700 hover:border-teal-500/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 rounded-xl">
                    <FileText className="w-4 h-4" />
                  </div>
                  <span className="font-semibold text-sm text-gray-800 dark:text-slate-100">
                    Termos de Uso
                  </span>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 dark:text-slate-400" />
              </a>
            </section>

            {/* Seção: Zona de Perigo */}
            <section className="flex flex-col gap-3">
              <div className="bg-red-50/50 dark:bg-red-900/20 p-4 rounded-[24px] border border-red-100 dark:border-red-900/50">
                <div className="flex items-center gap-2 mb-3">
                  <ShieldAlert className="w-5 h-5 text-red-500 dark:text-red-400" />
                  <h4 className="font-bold text-red-600 dark:text-red-400">Zona de Perigo</h4>
                </div>
                <p className="text-sm text-red-600/80 dark:text-red-400/80 mb-4 font-medium">
                  Ao excluir sua conta, você perderá acesso a todos os prontuários e agendamentos.
                </p>
                <Button
                  variant="alert"
                  fullWidth
                  onClick={() => {
                    onClose();
                    if (onRequestDeleteAccount) onRequestDeleteAccount();
                  }}
                >
                  Excluir Conta
                </Button>
              </div>
            </section>
          </div>

        </div>

        {/* Footer */}
        <div className="mt-1 md:flex md:justify-end">
          <div className="w-full md:w-56">
            <Button fullWidth onClick={onClose}>
              Salvar e Fechar
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
}

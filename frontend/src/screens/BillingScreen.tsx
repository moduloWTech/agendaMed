import { useCallback, useEffect, useState } from 'react';
import { Check, Sparkles, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/Button';
import { FeedbackModal } from '../components/ui/FeedbackModal';

export interface BillingStatus {
  enabled: boolean;
  plan: 'FREE' | 'FAMILY' | 'LEGACY';
  price: number;
  status: string;
  paidUntil: string | null;
  trialUntil?: string | null;
  hasSubscription: boolean;
  storageLimitBytes: number;
  storageUsedBytes: number;
}

function hasPaidAccess(billing: BillingStatus, now = Date.now()) {
  return Date.parse(billing.paidUntil ?? '') > now;
}

export function BillingScreen() {
  const { user, logout } = useAuth();
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [notice, setNotice] = useState('');
  const admin = user?.role === 'ADMIN';
  const now = Date.now();
  const trialUntil = Date.parse(billing?.trialUntil ?? '');
  const trialDays = billing?.plan === 'FAMILY' && trialUntil > now && !hasPaidAccess(billing, now)
    ? Math.ceil((trialUntil - now) / 86_400_000)
    : 0;
  const inTrial = trialDays > 0;

  const load = useCallback(async () => {
    try {
      setBilling(await api.get('/api/billing/status'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível consultar o plano.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const action = async (name: 'checkout' | 'sync' | 'cancel') => {
    setBusy(true);
    setConfirmCancel(false);
    try {
      const result = await api.post(`/api/billing/${name}`, {});
      if (name === 'checkout') {
        const url = new URL(result.url);
        if (
          url.protocol !== 'https:' ||
          !(url.hostname === 'mercadopago.com.br' || url.hostname.endsWith('.mercadopago.com.br'))
        ) {
          throw new Error('Link de pagamento inválido.');
        }
        window.location.assign(url.href);
      } else {
        setBilling(result);
        setNotice(
          name === 'cancel'
            ? 'Renovação cancelada. O acesso Família continua até o fim do período pago.'
            : hasPaidAccess(result)
              ? 'Pagamento confirmado. Seu plano Família está ativo.'
              : 'Ainda não há pagamento aprovado para um período vigente. Você pode tentar atualizar novamente em alguns instantes.'
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível concluir a solicitação.');
    } finally {
      setBusy(false);
    }
  };

  const storagePercent = billing
    ? Math.min(100, Math.round((billing.storageUsedBytes / Math.max(1, billing.storageLimitBytes)) * 100))
    : 0;

  return (
    <main className="min-h-screen bg-[#F4F7FA] dark:bg-slate-950 text-slate-900 dark:text-white p-5 md:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <a
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-slate-900 text-[#04273A] dark:text-[#CBE6EB] font-bold text-sm shadow-xs border border-slate-100 dark:border-slate-800 hover:bg-[#CBE6EB]/40 transition-colors"
          >
            ← Voltar ao AgendaMed
          </a>
          <button
            type="button"
            onClick={logout}
            className="text-xs font-bold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer"
          >
            Sair da conta
          </button>
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#175C7A] dark:text-[#CBE6EB] mb-1">
            <Sparkles className="w-3.5 h-3.5" /> Assinatura
          </span>
          <h1 className="text-3xl font-black text-[#04273A] dark:text-white tracking-tight">
            Plano da sua família
          </h1>
        </div>

        {!billing && (
          <p role="status" className="text-sm font-medium text-slate-500">
            Carregando plano…
          </p>
        )}

        {billing && !billing.enabled && (
          <div className="rounded-[28px] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 shadow-xs">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Seu acesso atual está preservado. Não é necessário contratar uma assinatura.
            </p>
          </div>
        )}

        {billing?.enabled && (
          <>
            <section className="rounded-[28px] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="text-xl font-extrabold text-[#04273A] dark:text-white">
                  Plano atual: {inTrial ? 'Família em teste' : billing.plan === 'FAMILY' ? 'Família' : 'Gratuito'}
                </h2>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    billing.plan === 'FAMILY'
                      ? 'bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A]'
                      : 'bg-[#F4F7FA] dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {inTrial ? (trialDays === 1 ? 'Falta 1 dia' : `Faltam ${trialDays} dias`) : billing.plan === 'FAMILY' ? 'Ativo' : 'Básico'}
                </span>
              </div>

              {inTrial && (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Ao fim do bônus, sua família volta ao plano Gratuito se você não contratar uma assinatura.
                </p>
              )}
              {!inTrial && billing.paidUntil && (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Acesso pago até {new Date(billing.paidUntil).toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza' })}.
                </p>
              )}
              {billing.status === 'cancelled' && (
                <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">Renovação cancelada.</p>
              )}
              {billing.status === 'pending' && (
                <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
                  Pagamento pendente. O retorno do checkout não confirma a assinatura.
                </p>
              )}

              <div className="pt-2 space-y-1.5">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Arquivos armazenados: {(billing.storageUsedBytes / 1024 / 1024).toFixed(1)} MB de{' '}
                  {billing.storageLimitBytes / 1024 / 1024} MB.
                </p>
                <div className="w-full h-2 rounded-full bg-[#F4F7FA] dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#04273A] dark:bg-[#CBE6EB] transition-all duration-500"
                    style={{ width: `${storagePercent}%` }}
                  />
                </div>
              </div>
            </section>

            <div className="grid md:grid-cols-2 gap-5">
              <section className="rounded-[28px] bg-white dark:bg-slate-900 p-6 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none">
                <h2 className="font-extrabold text-xl text-[#04273A] dark:text-white">Gratuito</h2>
                <p className="text-3xl font-black text-[#04273A] dark:text-white my-3">R$ 0</p>
                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {[
                    '1 paciente e acesso do administrador responsável',
                    'Medicamentos e lembretes',
                    'Confirmação de doses',
                    'Histórico dos últimos 7 dias',
                    'Agenda de consultas',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#F4F7FA] dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-[28px] bg-white dark:bg-slate-900 p-6 border-2 border-[#04273A] dark:border-[#CBE6EB] shadow-[0_14px_38px_rgba(4,39,58,0.09)] dark:shadow-none space-y-4 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <h2 className="font-extrabold text-xl text-[#04273A] dark:text-white">Família</h2>
                  <span className="px-3 py-1 rounded-full bg-[#CBE6EB] text-[#04273A] text-[10px] font-black uppercase tracking-wider">
                    Recomendado
                  </span>
                </div>
                <p className="text-3xl font-black text-[#04273A] dark:text-white">
                  {billing.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">/mês</span>
                </p>
                <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                  {[
                    '1 paciente e cuidadores convidados',
                    'Todos os recursos gratuitos',
                    'Histórico completo',
                    'Relatórios em PDF',
                    'Cofre de documentos — 100 MB compartilhados com fotos',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed flex items-start gap-2 pt-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    Cobrança mensal recorrente pelo Mercado Pago. Cancele a renovação quando quiser. Seus registros são preservados ao voltar ao gratuito.
                  </span>
                </p>
                {admin &&
                  (billing.plan === 'FREE' || inTrial) &&
                  (!billing.hasSubscription || ['pending', 'cancelled'].includes(billing.status)) && (
                    <Button
                      disabled={busy}
                      fullWidth
                      className="rounded-full py-3.5"
                      onClick={() => void action('checkout')}
                    >
                      {billing.status === 'pending' ? 'Continuar pagamento' : 'Assinar Família'}
                    </Button>
                  )}
              </section>
            </div>

            {admin ? (
              <div className="flex flex-wrap gap-3">
                {billing.hasSubscription && (
                  <Button disabled={busy} variant="outline" className="rounded-full" onClick={() => void action('sync')}>
                    Atualizar situação do pagamento
                  </Button>
                )}
                {billing.hasSubscription && billing.status !== 'cancelled' && (
                  <Button
                    disabled={busy}
                    variant="outline"
                    className="rounded-full"
                    onClick={() => setConfirmCancel(true)}
                  >
                    Cancelar renovação
                  </Button>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Peça ao administrador da família para gerenciar a assinatura.
              </p>
            )}
          </>
        )}
      </div>

      <FeedbackModal isOpen={!!error} onClose={() => setError('')} title="Não foi possível concluir" message={error} type="error" />
      <FeedbackModal isOpen={!!notice} onClose={() => setNotice('')} title="Assinatura atualizada" message={notice} />
      <FeedbackModal
        isOpen={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancelar renovação?"
        message="As próximas cobranças serão interrompidas. O acesso Família será mantido até o fim do período pago. Depois, o compartilhamento e os recursos pagos ficarão indisponíveis, sem apagar os dados."
        onConfirm={() => void action('cancel')}
        confirmText="Cancelar renovação"
        type="warning"
      />
    </main>
  );
}

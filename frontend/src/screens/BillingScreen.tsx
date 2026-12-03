import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/Button';
import { FeedbackModal } from '../components/ui/FeedbackModal';

export interface BillingStatus {
  enabled: boolean; plan: 'FREE' | 'FAMILY' | 'LEGACY'; price: number;
  status: string; paidUntil: string | null; hasSubscription: boolean;
  storageLimitBytes: number; storageUsedBytes: number;
}
export function BillingScreen() {
  const { user, logout } = useAuth();
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [notice, setNotice] = useState('');
  const admin = user?.role === 'ADMIN';
  const load = useCallback(async () => {
    try { setBilling(await api.get('/api/billing/status')); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível consultar o plano.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const action = async (name: 'checkout' | 'sync' | 'cancel') => {
    setBusy(true); setConfirmCancel(false);
    try {
      const result = await api.post(`/api/billing/${name}`, {});
      if (name === 'checkout') {
        const url = new URL(result.url);
        if (url.protocol !== 'https:' || !(url.hostname === 'mercadopago.com.br' || url.hostname.endsWith('.mercadopago.com.br'))) throw new Error('Link de pagamento inválido.');
        window.location.assign(url.href);
      } else {
        setBilling(result);
        setNotice(name === 'cancel' ? 'Renovação cancelada. O acesso Família continua até o fim do período pago.' : result.plan === 'FAMILY' ? 'Pagamento confirmado. Seu plano Família está ativo.' : 'Ainda não há pagamento aprovado para um período vigente. Você pode tentar atualizar novamente em alguns instantes.');
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível concluir a solicitação.'); }
    finally { setBusy(false); }
  };
  return <main className="min-h-screen bg-gray-50 dark:bg-slate-900 text-slate-900 dark:text-white p-5 md:p-10">
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between gap-4"><a href="/" className="text-[var(--color-primary)] font-semibold">← Voltar ao AgendaMed</a><button onClick={logout}>Sair da conta</button></div>
      <h1 className="text-3xl font-bold">Plano da sua família</h1>
      {!billing && <p role="status">Carregando plano…</p>}
      {billing && !billing.enabled && <p>Seu acesso atual está preservado. Não é necessário contratar uma assinatura.</p>}
      {billing?.enabled && <>
        <section className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 space-y-3">
          <h2 className="text-xl font-bold">Plano atual: {billing.plan === 'FAMILY' ? 'Família' : 'Gratuito'}</h2>
          {billing.paidUntil && <p>Acesso pago até {new Date(billing.paidUntil).toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza' })}.</p>}
          {billing.status === 'cancelled' && <p>Renovação cancelada.</p>}
          {billing.status === 'pending' && <p>Pagamento pendente. O retorno do checkout não confirma a assinatura.</p>}
          <p>Arquivos armazenados: {(billing.storageUsedBytes / 1024 / 1024).toFixed(1)} MB de {billing.storageLimitBytes / 1024 / 1024} MB.</p>
        </section>
        <div className="grid md:grid-cols-2 gap-5">
          <section className="rounded-2xl bg-white dark:bg-slate-800 p-6 border border-slate-200 dark:border-slate-700">
            <h2 className="font-bold text-xl">Gratuito</h2><p className="text-2xl my-3">R$ 0</p>
            <ul className="space-y-2"><li>1 paciente e acesso do administrador responsável</li><li>Medicamentos e lembretes</li><li>Confirmação de doses</li><li>Histórico dos últimos 7 dias</li><li>Agenda de consultas</li></ul>
          </section>
          <section className="rounded-2xl bg-white dark:bg-slate-800 p-6 border-2 border-[var(--color-primary)] space-y-3">
            <h2 className="font-bold text-xl">Família</h2><p className="text-2xl">{billing.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}<span className="text-base">/mês</span></p>
            <ul className="space-y-2"><li>1 paciente e cuidadores convidados</li><li>Todos os recursos gratuitos</li><li>Histórico completo</li><li>Relatórios em PDF</li><li>Cofre de documentos — 100 MB compartilhados com fotos</li></ul>
            <p className="text-sm">Cobrança mensal recorrente pelo Mercado Pago. Cancele a renovação quando quiser. Seus registros são preservados ao voltar ao gratuito.</p>
            {admin && billing.plan === 'FREE' && (!billing.hasSubscription || ['pending', 'cancelled'].includes(billing.status)) && <Button disabled={busy} fullWidth onClick={() => void action('checkout')}>{billing.status === 'pending' ? 'Continuar pagamento' : 'Assinar Família'}</Button>}
          </section>
        </div>
        {admin ? <div className="flex flex-wrap gap-3">
          {billing.hasSubscription && <Button disabled={busy} variant="outline" onClick={() => void action('sync')}>Atualizar situação do pagamento</Button>}
          {billing.hasSubscription && billing.status !== 'cancelled' && <Button disabled={busy} variant="outline" onClick={() => setConfirmCancel(true)}>Cancelar renovação</Button>}
        </div> : <p>Peça ao administrador da família para gerenciar a assinatura.</p>}
      </>}
    </div>
    <FeedbackModal isOpen={!!error} onClose={() => setError('')} title="Não foi possível concluir" message={error} type="error" />
    <FeedbackModal isOpen={!!notice} onClose={() => setNotice('')} title="Assinatura atualizada" message={notice} />
    <FeedbackModal isOpen={confirmCancel} onClose={() => setConfirmCancel(false)} title="Cancelar renovação?" message="As próximas cobranças serão interrompidas. O acesso Família será mantido até o fim do período pago. Depois, o compartilhamento e os recursos pagos ficarão indisponíveis, sem apagar os dados." onConfirm={() => void action('cancel')} confirmText="Cancelar renovação" type="warning" />
  </main>;
}

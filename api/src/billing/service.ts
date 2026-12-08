import { createHash } from 'node:crypto';
import { prisma } from '../DB/prisma.config';
import type { Prisma, BillingAccount } from '../generated/prisma/client';
import { MercadoPago, validateSubscription, checkoutUrl } from './mercadopago';
import { BillingError, enabled, planFor, paidThrough, PRICE, STORAGE_BYTES } from './policy';

type Tx = Prisma.TransactionClient;
export class BillingService {
  constructor(private db = prisma, private provider = new MercadoPago()) {}
  async account(tenantId: string) {
    if (!enabled()) return null;
    return this.db.billingAccount.findUnique({ where: { tenantId } });
  }
  async status(tenantId: string) {
    const account = await this.account(tenantId);
    return { enabled: enabled() && !!account, plan: planFor(account), price: PRICE, currency: 'BRL',
      status: account?.status ?? 'LEGACY', paidUntil: account?.paidUntil ?? null, trialUntil: account?.trialUntil ?? null,
      hasSubscription: !!account?.subscriptionId, storageLimitBytes: STORAGE_BYTES,
      storageUsedBytes: account?.uploadedBytes ?? 0 };
  }
  private async locked<T>(tenantId: string, action: (tx: Tx, account: BillingAccount) => Promise<T>) {
    if (!enabled()) throw new BillingError('Assinaturas ainda não estão disponíveis.', 503, 'BILLING_DISABLED');
    return this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT "tenantId" FROM "BillingAccount" WHERE "tenantId" = ${tenantId} FOR UPDATE`;
      const account = await tx.billingAccount.findUnique({ where: { tenantId } });
      if (!account) throw new BillingError('Esta família mantém o acesso anterior e não precisa assinar.', 409, 'LEGACY_ACCOUNT');
      return action(tx, account);
    }, { timeout: 60000, maxWait: 10000 });
  }
  async checkout(tenantId: string, email: string) {
    const origin = new URL(process.env.BILLING_FRONTEND_URL ?? '');
    if (origin.protocol !== 'https:' && origin.hostname !== 'localhost') throw new BillingError('Endereço de retorno do pagamento não configurado.', 503, 'BILLING_UNAVAILABLE');
    const backUrl = new URL('/assinatura?retorno=1', origin).href;
    return this.locked(tenantId, async (tx, account) => {
      let reference = account.reference;
      if (account.subscriptionId) {
        const current = await this.provider.getSubscription(account.subscriptionId);
        validateSubscription(current, reference);
        if (current.status === 'pending') return { url: checkoutUrl(current.init_point) };
        const hasPaidAccess = account.paidUntil && account.paidUntil > new Date();
        if (current.status !== 'cancelled' || hasPaidAccess) throw new BillingError('Você já possui uma assinatura. Consulte o plano atual antes de assinar novamente.', 409, 'SUBSCRIPTION_EXISTS');
        // Referência determinística permite recuperar uma criação remota caso a gravação local falhe.
        reference = createHash('sha256').update(`${tenantId}:${current.id}`).digest('hex');
      }
      const existing = await this.provider.findSubscription(reference);
      const subscription = existing ?? await this.provider.create(reference, email, backUrl);
      validateSubscription(subscription, reference);
      await tx.billingAccount.update({ where: { tenantId }, data: { reference, subscriptionId: subscription.id, status: subscription.status, paidUntil: null } });
      return { url: checkoutUrl(subscription.init_point) };
    });
  }
  async sync(tenantId: string) {
    return this.locked(tenantId, async (tx, account) => {
      if (!account.subscriptionId) return;
      const subscription = await this.provider.getSubscription(account.subscriptionId);
      validateSubscription(subscription, account.reference);
      const invoices = await this.provider.invoices(subscription.id);
      let paidUntil: Date | null = null;
      for (const invoice of invoices) {
        if (invoice.preapproval_id !== subscription.id || !invoice.payment?.id) continue;
        // Eventos antigos não restauram pagamentos reembolsados: consultar sempre o estado atual.
        const payment = await this.provider.payment(invoice.payment.id);
        if (payment.live_mode !== (process.env.MP_LIVE_MODE === 'true')) continue;
        const end = paidThrough(invoice.debit_date, payment);
        if (end && new Date(invoice.debit_date) <= new Date() && (!paidUntil || end > paidUntil)) paidUntil = end;
      }
      await tx.billingAccount.update({ where: { tenantId }, data: { status: subscription.status, paidUntil } });
    });
  }
  async cancel(tenantId: string) {
    return this.locked(tenantId, async (tx, account) => {
      if (!account.subscriptionId) throw new BillingError('Não há assinatura para cancelar.', 409, 'NO_SUBSCRIPTION');
      const current = await this.provider.getSubscription(account.subscriptionId);
      validateSubscription(current, account.reference);
      if (current.status !== 'cancelled') await this.provider.cancel(current.id);
      // Interrompe cobranças futuras e preserva o período que já foi pago.
      await tx.billingAccount.update({ where: { tenantId }, data: { status: 'cancelled' } });
    });
  }
  async webhook(topic: string, id: string) {
    let subscriptionIds: string[] = [];
    if (topic === 'subscription_preapproval') subscriptionIds = [id];
    if (topic === 'subscription_authorized_payment') subscriptionIds = [(await this.provider.invoice(id)).preapproval_id];
    if (topic === 'payment') subscriptionIds = (await this.provider.invoices(undefined, id)).map(invoice => invoice.preapproval_id);
    for (const subscriptionId of new Set(subscriptionIds)) {
      // Eventos de outras aplicações da conta Mercado Pago não alteram famílias locais.
      const account = await this.db.billingAccount.findUnique({ where: { subscriptionId } });
      if (account) await this.sync(account.tenantId);
    }
  }
}
export const billingService = new BillingService();

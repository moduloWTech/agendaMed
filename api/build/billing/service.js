"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.billingService = exports.BillingService = void 0;
const node_crypto_1 = require("node:crypto");
const prisma_config_1 = require("../DB/prisma.config");
const mercadopago_1 = require("./mercadopago");
const policy_1 = require("./policy");
class BillingService {
    db;
    provider;
    constructor(db = prisma_config_1.prisma, provider = new mercadopago_1.MercadoPago()) {
        this.db = db;
        this.provider = provider;
    }
    async account(tenantId) {
        if (!(0, policy_1.enabled)())
            return null;
        return this.db.billingAccount.findUnique({ where: { tenantId } });
    }
    async status(tenantId) {
        const account = await this.account(tenantId);
        return { enabled: (0, policy_1.enabled)() && !!account, plan: (0, policy_1.planFor)(account), price: policy_1.PRICE, currency: 'BRL',
            status: account?.status ?? 'LEGACY', paidUntil: account?.paidUntil ?? null,
            hasSubscription: !!account?.subscriptionId, storageLimitBytes: policy_1.STORAGE_BYTES,
            storageUsedBytes: account?.uploadedBytes ?? 0 };
    }
    async locked(tenantId, action) {
        if (!(0, policy_1.enabled)())
            throw new policy_1.BillingError('Assinaturas ainda não estão disponíveis.', 503, 'BILLING_DISABLED');
        return this.db.$transaction(async (tx) => {
            await tx.$queryRaw `SELECT "tenantId" FROM "BillingAccount" WHERE "tenantId" = ${tenantId} FOR UPDATE`;
            const account = await tx.billingAccount.findUnique({ where: { tenantId } });
            if (!account)
                throw new policy_1.BillingError('Esta família mantém o acesso anterior e não precisa assinar.', 409, 'LEGACY_ACCOUNT');
            return action(tx, account);
        }, { timeout: 60000, maxWait: 10000 });
    }
    async checkout(tenantId, email) {
        const origin = new URL(process.env.BILLING_FRONTEND_URL ?? '');
        if (origin.protocol !== 'https:' && origin.hostname !== 'localhost')
            throw new policy_1.BillingError('Endereço de retorno do pagamento não configurado.', 503, 'BILLING_UNAVAILABLE');
        const backUrl = new URL('/assinatura?retorno=1', origin).href;
        return this.locked(tenantId, async (tx, account) => {
            let reference = account.reference;
            if (account.subscriptionId) {
                const current = await this.provider.getSubscription(account.subscriptionId);
                (0, mercadopago_1.validateSubscription)(current, reference);
                if (current.status === 'pending')
                    return { url: (0, mercadopago_1.checkoutUrl)(current.init_point) };
                if (current.status !== 'cancelled' || (0, policy_1.planFor)(account) === 'FAMILY')
                    throw new policy_1.BillingError('Você já possui uma assinatura. Consulte o plano atual antes de assinar novamente.', 409, 'SUBSCRIPTION_EXISTS');
                // Referência determinística permite recuperar uma criação remota caso a gravação local falhe.
                reference = (0, node_crypto_1.createHash)('sha256').update(`${tenantId}:${current.id}`).digest('hex');
            }
            const existing = await this.provider.findSubscription(reference);
            const subscription = existing ?? await this.provider.create(reference, email, backUrl);
            (0, mercadopago_1.validateSubscription)(subscription, reference);
            await tx.billingAccount.update({ where: { tenantId }, data: { reference, subscriptionId: subscription.id, status: subscription.status, paidUntil: null } });
            return { url: (0, mercadopago_1.checkoutUrl)(subscription.init_point) };
        });
    }
    async sync(tenantId) {
        return this.locked(tenantId, async (tx, account) => {
            if (!account.subscriptionId)
                return;
            const subscription = await this.provider.getSubscription(account.subscriptionId);
            (0, mercadopago_1.validateSubscription)(subscription, account.reference);
            const invoices = await this.provider.invoices(subscription.id);
            let paidUntil = null;
            for (const invoice of invoices) {
                if (invoice.preapproval_id !== subscription.id || !invoice.payment?.id)
                    continue;
                // Eventos antigos não restauram pagamentos reembolsados: consultar sempre o estado atual.
                const payment = await this.provider.payment(invoice.payment.id);
                if (payment.live_mode !== (process.env.MP_LIVE_MODE === 'true'))
                    continue;
                const end = (0, policy_1.paidThrough)(invoice.debit_date, payment);
                if (end && new Date(invoice.debit_date) <= new Date() && (!paidUntil || end > paidUntil))
                    paidUntil = end;
            }
            await tx.billingAccount.update({ where: { tenantId }, data: { status: subscription.status, paidUntil } });
        });
    }
    async cancel(tenantId) {
        return this.locked(tenantId, async (tx, account) => {
            if (!account.subscriptionId)
                throw new policy_1.BillingError('Não há assinatura para cancelar.', 409, 'NO_SUBSCRIPTION');
            const current = await this.provider.getSubscription(account.subscriptionId);
            (0, mercadopago_1.validateSubscription)(current, account.reference);
            if (current.status !== 'cancelled')
                await this.provider.cancel(current.id);
            // Interrompe cobranças futuras e preserva o período que já foi pago.
            await tx.billingAccount.update({ where: { tenantId }, data: { status: 'cancelled' } });
        });
    }
    async webhook(topic, id) {
        let subscriptionIds = [];
        if (topic === 'subscription_preapproval')
            subscriptionIds = [id];
        if (topic === 'subscription_authorized_payment')
            subscriptionIds = [(await this.provider.invoice(id)).preapproval_id];
        if (topic === 'payment')
            subscriptionIds = (await this.provider.invoices(undefined, id)).map(invoice => invoice.preapproval_id);
        for (const subscriptionId of new Set(subscriptionIds)) {
            // Eventos de outras aplicações da conta Mercado Pago não alteram famílias locais.
            const account = await this.db.billingAccount.findUnique({ where: { subscriptionId } });
            if (account)
                await this.sync(account.tenantId);
        }
    }
}
exports.BillingService = BillingService;
exports.billingService = new BillingService();

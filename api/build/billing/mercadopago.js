"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MercadoPago = void 0;
exports.validateSubscription = validateSubscription;
exports.checkoutUrl = checkoutUrl;
const policy_1 = require("./policy");
class MercadoPago {
    token;
    transport;
    constructor(token = process.env.MP_ACCESS_TOKEN ?? '', transport = fetch) {
        this.token = token;
        this.transport = transport;
    }
    async request(path, method = 'GET', body, key) {
        if (!this.token)
            throw new policy_1.BillingError('O pagamento ainda não está disponível. Tente novamente mais tarde.', 503, 'BILLING_UNAVAILABLE');
        let response;
        try {
            response = await this.transport(`https://api.mercadopago.com${path}`, {
                method, signal: AbortSignal.timeout(10000),
                headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json', ...(key ? { 'X-Idempotency-Key': key } : {}) },
                body: body === undefined ? undefined : JSON.stringify(body),
            });
        }
        catch {
            throw new policy_1.BillingError('Não foi possível conectar ao Mercado Pago. Tente novamente.', 503, 'BILLING_UNAVAILABLE');
        }
        if (!response.ok)
            throw new policy_1.BillingError('O Mercado Pago não concluiu a solicitação. Confira sua conta de pagamento ou tente novamente.', 502, 'PAYMENT_PROVIDER_ERROR');
        return response.json();
    }
    getSubscription(id) { return this.request(`/preapproval/${encodeURIComponent(id)}`); }
    async findSubscription(reference) {
        const result = await this.request(`/preapproval/search?external_reference=${encodeURIComponent(reference)}`);
        const matches = result.results.filter(item => item.external_reference === reference);
        if (matches.length > 1)
            throw new policy_1.BillingError('Encontramos mais de uma assinatura. Entre em contato com o suporte.', 409, 'DUPLICATE_SUBSCRIPTION');
        return matches[0] ?? null;
    }
    create(reference, email, backUrl) {
        return this.request('/preapproval', 'POST', {
            reason: 'AgendaMed Família', external_reference: reference, payer_email: email,
            auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: policy_1.PRICE, currency_id: 'BRL' },
            back_url: backUrl, status: 'pending',
        }, reference);
    }
    cancel(id) { return this.request(`/preapproval/${encodeURIComponent(id)}`, 'PUT', { status: 'cancelled' }); }
    async invoices(subscriptionId, paymentId) {
        const invoices = [];
        for (let offset = 0; offset < 10000; offset += 100) {
            const params = new URLSearchParams({ limit: '100', offset: String(offset), ...(subscriptionId ? { preapproval_id: subscriptionId } : {}), ...(paymentId ? { payment_id: paymentId } : {}) });
            const result = await this.request(`/authorized_payments/search?${params}`);
            invoices.push(...result.results);
            if (invoices.length >= result.paging.total)
                return invoices;
            if (!result.results.length)
                break;
        }
        throw new policy_1.BillingError('Não foi possível conferir todas as cobranças. Tente novamente.', 503, 'BILLING_UNAVAILABLE');
    }
    invoice(id) { return this.request(`/authorized_payments/${encodeURIComponent(id)}`); }
    payment(id) { return this.request(`/v1/payments/${encodeURIComponent(id)}`); }
}
exports.MercadoPago = MercadoPago;
function validateSubscription(subscription, reference) {
    const recurring = subscription.auto_recurring;
    if (subscription.external_reference !== reference || recurring?.currency_id !== 'BRL' || Math.round(recurring?.transaction_amount * 100) !== 1990 || recurring?.frequency !== 1 || recurring?.frequency_type !== 'months') {
        throw new policy_1.BillingError('A assinatura não corresponde ao plano desta família.', 409, 'SUBSCRIPTION_MISMATCH');
    }
}
function checkoutUrl(url) {
    if (!url)
        throw new policy_1.BillingError('Esta assinatura não possui um link de pagamento disponível.', 409, 'CHECKOUT_UNAVAILABLE');
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !(parsed.hostname === 'mercadopago.com.br' || parsed.hostname.endsWith('.mercadopago.com.br')))
        throw new policy_1.BillingError('Link de pagamento inválido.', 502, 'CHECKOUT_UNAVAILABLE');
    return parsed.href;
}

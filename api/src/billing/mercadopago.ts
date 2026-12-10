import { BillingError, PRICE, type Payment } from './policy';
export interface Subscription {
  id: string; external_reference: string; status: string; init_point?: string;
  auto_recurring: { frequency: number; frequency_type: string; transaction_amount: number; currency_id: string };
}
export interface Invoice {
  id: number; preapproval_id: string; debit_date: string;
  payment?: { id: number; status: string };
}

export class MercadoPagoRequestError extends BillingError {
  constructor(readonly operation: string, readonly providerStatus: number, readonly providerRequestId?: string) {
    super('O Mercado Pago não concluiu a solicitação. Confira sua conta de pagamento ou tente novamente.', 502, 'PAYMENT_PROVIDER_ERROR');
  }
}

export class MercadoPago {
  constructor(private token = process.env.MP_ACCESS_TOKEN ?? '', private transport = fetch) {}
  async request<T>(path: string, method = 'GET', body?: unknown, key?: string): Promise<T> {
    if (!this.token) throw new BillingError('O pagamento ainda não está disponível. Tente novamente mais tarde.', 503, 'BILLING_UNAVAILABLE');
    let response: Response;
    try {
      response = await this.transport(`https://api.mercadopago.com${path}`, {
        method, signal: AbortSignal.timeout(10000),
        headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json', ...(key ? { 'X-Idempotency-Key': key } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch { throw new BillingError('Não foi possível conectar ao Mercado Pago. Tente novamente.', 503, 'BILLING_UNAVAILABLE'); }
    if (!response.ok) {
      const resource = path.startsWith('/preapproval/search?') ? 'preapproval/search' : path.split(/[/?]/)[1];
      const requestId = response.headers.get('x-request-id');
      const safeRequestId = requestId && /^[a-z0-9_-]{1,100}$/i.test(requestId) ? requestId : undefined;
      throw new MercadoPagoRequestError(`${method} /${resource}`, response.status, safeRequestId);
    }
    return response.json() as Promise<T>;
  }
  getSubscription(id: string) { return this.request<Subscription>(`/preapproval/${encodeURIComponent(id)}`); }
  async findSubscription(reference: string) {
    const result = await this.request<{ results: Subscription[] }>(`/preapproval/search?external_reference=${encodeURIComponent(reference)}`);
    const matches = result.results.filter(item => item.external_reference === reference);
    if (matches.length > 1) throw new BillingError('Encontramos mais de uma assinatura. Entre em contato com o suporte.', 409, 'DUPLICATE_SUBSCRIPTION');
    return matches[0] ?? null;
  }
  create(reference: string, email: string, backUrl: string) {
    return this.request<Subscription>('/preapproval', 'POST', {
      reason: 'AgendaMed Família', external_reference: reference, payer_email: email,
      auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: PRICE, currency_id: 'BRL' },
      back_url: backUrl, status: 'pending',
    }, reference);
  }
  cancel(id: string) { return this.request<Subscription>(`/preapproval/${encodeURIComponent(id)}`, 'PUT', { status: 'cancelled' }); }
  async invoices(subscriptionId?: string, paymentId?: string) {
    const invoices: Invoice[] = [];
    for (let offset = 0; offset < 10000; offset += 10) {
      const params = new URLSearchParams({ limit: '10', offset: String(offset), ...(subscriptionId ? { preapproval_id: subscriptionId } : {}), ...(paymentId ? { payment_id: paymentId } : {}) });
      const result = await this.request<{ results: Invoice[]; paging: { total: number } }>(`/authorized_payments/search?${params}`);
      invoices.push(...result.results);
      if (invoices.length >= result.paging.total) return invoices;
      if (!result.results.length) break;
    }
    throw new BillingError('Não foi possível conferir todas as cobranças. Tente novamente.', 503, 'BILLING_UNAVAILABLE');
  }
  invoice(id: string) { return this.request<Invoice>(`/authorized_payments/${encodeURIComponent(id)}`); }
  payment(id: number) { return this.request<Payment>(`/v1/payments/${encodeURIComponent(id)}`); }
}
export function validateSubscription(subscription: Subscription, reference: string) {
  const recurring = subscription.auto_recurring;
  if (subscription.external_reference !== reference || recurring?.currency_id !== 'BRL' || Math.round(recurring?.transaction_amount * 100) !== 1990 || recurring?.frequency !== 1 || recurring?.frequency_type !== 'months') {
    throw new BillingError('A assinatura não corresponde ao plano desta família.', 409, 'SUBSCRIPTION_MISMATCH');
  }
}
export function checkoutUrl(url?: string) {
  if (!url) throw new BillingError('Esta assinatura não possui um link de pagamento disponível.', 409, 'CHECKOUT_UNAVAILABLE');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || !(parsed.hostname === 'mercadopago.com.br' || parsed.hostname.endsWith('.mercadopago.com.br'))) throw new BillingError('Link de pagamento inválido.', 502, 'CHECKOUT_UNAVAILABLE');
  return parsed.href;
}

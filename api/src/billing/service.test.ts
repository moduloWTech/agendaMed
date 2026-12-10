import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BillingService } from './service';
import { MercadoPago, MercadoPagoRequestError, validateSubscription, checkoutUrl } from './mercadopago';
import type { prisma } from '../DB/prisma.config';

const subscription = { id: 'sub-a', external_reference: 'ref-a', status: 'authorized', auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: 19.90, currency_id: 'BRL' } };
test('assinatura precisa corresponder à referência, moeda, preço e frequência', () => {
  assert.doesNotThrow(() => validateSubscription(subscription, 'ref-a'));
  assert.throws(() => validateSubscription(subscription, 'ref-b'));
  assert.throws(() => validateSubscription({ ...subscription, auto_recurring: { ...subscription.auto_recurring, transaction_amount: 1 } }, 'ref-a'));
  assert.throws(() => checkoutUrl('https://mercadopago.com.br.evil.example/pay'));
});
test('reconciliação é idempotente; falha de renovação não apaga período pago; estorno revoga acesso', async () => {
  const prev = process.env.BILLING_ENABLED; const prevMode = process.env.MP_LIVE_MODE;
  process.env.BILLING_ENABLED = 'true'; process.env.MP_LIVE_MODE = 'false';
  const account = { tenantId: 'a', reference: 'ref-a', subscriptionId: 'sub-a', status: 'pending', paidUntil: null as Date | null };
  const debit = new Date(); debit.setUTCDate(debit.getUTCDate() - 2);
  let approvedStatus = 'approved';
  const provider = {
    getSubscription: async () => subscription,
    invoices: async () => [ { preapproval_id: 'sub-a', debit_date: debit.toISOString(), payment: { id: 1 } }, { preapproval_id: 'sub-a', debit_date: new Date().toISOString(), payment: { id: 2 } } ],
    payment: async (id: number) => ({ status: id === 1 ? approvedStatus : 'rejected', transaction_amount: 19.9, currency_id: 'BRL', live_mode: false }),
    cancel: async () => ({ ...subscription, status: 'cancelled' }),
  } as unknown as MercadoPago;
  const db: any = { $queryRaw: async () => [], billingAccount: { findUnique: async () => account, update: async ({ data }: any) => Object.assign(account, data) } };
  db.$transaction = async (action: any) => action(db);
  const service = new BillingService(db as typeof prisma, provider);
  try {
    await service.sync('a'); const end = account.paidUntil!.toISOString();
    await service.sync('a'); assert.equal(account.paidUntil!.toISOString(), end);
    await service.cancel('a'); assert.equal(account.status, 'cancelled'); assert.equal(account.paidUntil!.toISOString(), end);
    approvedStatus = 'refunded'; await service.sync('a'); assert.equal(account.paidUntil, null);
  } finally {
    if (prev === undefined) delete process.env.BILLING_ENABLED; else process.env.BILLING_ENABLED = prev;
    if (prevMode === undefined) delete process.env.MP_LIVE_MODE; else process.env.MP_LIVE_MODE = prevMode;
  }
});
test('cliente Mercado Pago usa host fixo, não vaza erro técnico nem token', async () => {
  const transport: typeof fetch = async (input, options) => {
    assert.equal(input, 'https://api.mercadopago.com/preapproval/sub-a');
    assert.equal(options?.method, 'GET');
    return new Response('{"secret":"sensitive"}', { status: 400, headers: { 'x-request-id': 'mp-test-123' } });
  };
  const provider = new MercadoPago('test-token', transport);
  await assert.rejects(provider.getSubscription('sub-a'), error => {
    assert.ok(error instanceof MercadoPagoRequestError);
    assert.equal(error.operation, 'GET /preapproval');
    assert.equal(error.providerStatus, 400);
    assert.equal(error.providerRequestId, 'mp-test-123');
    assert.ok(!JSON.stringify(error).includes('sub-a'));
    assert.ok(!error.message.includes('sensitive'));
    return true;
  });
});

test('checkout recupera assinatura criada antes de falha local e não cria cobrança duplicada', async () => {
  const oldEnabled = process.env.BILLING_ENABLED; const oldUrl = process.env.BILLING_FRONTEND_URL;
  process.env.BILLING_ENABLED = 'true'; process.env.BILLING_FRONTEND_URL = 'https://example.com';
  const account = { tenantId: 'a', reference: 'ref-a', subscriptionId: null as string | null, status: 'FREE', paidUntil: null };
  let created: any = null; let creations = 0; let fail = true;
  const provider = {
    findSubscription: async () => created,
    create: async () => { creations++; created = { ...subscription, status: 'pending', init_point: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=sub-a' }; return created; },
    getSubscription: async () => created,
  } as unknown as MercadoPago;
  const db: any = { $queryRaw: async () => [], billingAccount: { findUnique: async () => account, update: async ({ data }: any) => { if (fail) { fail = false; throw new Error('database unavailable'); } return Object.assign(account, data); } } };
  db.$transaction = async (action: any) => action(db);
  const service = new BillingService(db, provider);
  try {
    await assert.rejects(service.checkout('a', 'user@example.com'));
    const result = await service.checkout('a', 'user@example.com');
    assert.equal(creations, 1); assert.match(result.url, /mercadopago/);
    await service.checkout('a', 'user@example.com'); assert.equal(creations, 1);
  } finally {
    if (oldEnabled === undefined) delete process.env.BILLING_ENABLED; else process.env.BILLING_ENABLED = oldEnabled;
    if (oldUrl === undefined) delete process.env.BILLING_FRONTEND_URL; else process.env.BILLING_FRONTEND_URL = oldUrl;
  }
});

test('bônus ativo permite substituir assinatura cancelada sem saldo pago', async () => {
  const previousEnabled = process.env.BILLING_ENABLED;
  const previousUrl = process.env.BILLING_FRONTEND_URL;
  process.env.BILLING_ENABLED = 'true';
  process.env.BILLING_FRONTEND_URL = 'https://example.com';
  const trialUntil = new Date(Date.now() + 86_400_000);
  const account = { tenantId: 'a', reference: 'ref-a', subscriptionId: 'sub-a', status: 'cancelled', paidUntil: null as Date | null, trialUntil };
  const provider = {
    getSubscription: async () => ({ ...subscription, status: 'cancelled' }),
    findSubscription: async () => null,
    create: async (reference: string) => ({
      ...subscription, id: 'sub-b', external_reference: reference, status: 'pending',
      init_point: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=sub-b',
    }),
  } as unknown as MercadoPago;
  const tx = {
    $queryRaw: async () => [],
    billingAccount: { findUnique: async () => account, update: async ({ data }: any) => Object.assign(account, data) },
  };
  const db = { ...tx, $transaction: async (action: (client: typeof tx) => unknown) => action(tx) };
  const service = new BillingService(db as unknown as typeof prisma, provider);
  try {
    account.paidUntil = trialUntil;
    await assert.rejects(service.checkout('a', 'user@example.com'), { code: 'SUBSCRIPTION_EXISTS' });
    account.paidUntil = null;
    assert.match((await service.checkout('a', 'user@example.com')).url, /sub-b/);
    assert.equal(account.trialUntil, trialUntil);
    assert.equal((await service.status('a')).plan, 'FAMILY');
  } finally {
    if (previousEnabled === undefined) delete process.env.BILLING_ENABLED; else process.env.BILLING_ENABLED = previousEnabled;
    if (previousUrl === undefined) delete process.env.BILLING_FRONTEND_URL; else process.env.BILLING_FRONTEND_URL = previousUrl;
  }
});

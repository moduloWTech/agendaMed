import { test } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { createHmac } from 'node:crypto';
import { registerBillingRoutes } from './routes';
import type { BillingService } from './service';

test('rotas usam família autenticada e impedem cuidador de gerenciar pagamentos', async () => {
  const calls: string[] = [];
  const service = {
    status: async (id: string) => { calls.push(id); return { plan: 'FREE' }; },
    cancel: async (id: string) => { calls.push(id); },
  } as unknown as BillingService;
  for (const role of ['ADMIN', 'CARE_GIVER']) {
    const app = Fastify();
    registerBillingRoutes(app, service, async (request: any) => { request.user = { id: 'user', tenantId: 'family-a', role }; });
    const result = await app.inject({ method: 'POST', url: '/api/billing/cancel', payload: { tenantId: 'family-b' } });
    assert.equal(result.statusCode, role === 'ADMIN' ? 200 : 403);
    const status = await app.inject('/api/billing/status?tenantId=family-b');
    assert.equal(status.statusCode, 200);
    await app.close();
  }
  assert.ok(calls.length > 0);
  assert.ok(calls.every(id => id === 'family-a'));
});

test('webhook exige assinatura e não confirma processamento que falhou', async () => {
  const previous = { enabled: process.env.BILLING_ENABLED, secret: process.env.MP_WEBHOOK_SECRET };
  process.env.BILLING_ENABLED = 'true'; process.env.MP_WEBHOOK_SECRET = 'webhook-test';
  const app = Fastify(); let calls = 0;
  registerBillingRoutes(app, { webhook: async () => { calls++; throw new Error('database unavailable'); } } as unknown as BillingService);
  try {
    const payload = { type: 'payment', data: { id: '123' } };
    assert.equal((await app.inject({ method: 'POST', url: '/api/billing/webhook?data.id=123', payload })).statusCode, 401);
    assert.equal(calls, 0);
    const ts = String(Date.now());
    const hash = createHmac('sha256', 'webhook-test').update(`id:123;request-id:req;ts:${ts};`).digest('hex');
    const headers = { 'x-request-id': 'req', 'x-signature': `ts=${ts},v1=${hash}` };
    assert.equal((await app.inject({ method: 'POST', url: '/api/billing/webhook?data.id=123', payload: { ...payload, data: { id: '456' } }, headers })).statusCode, 401);
    assert.equal((await app.inject({ method: 'POST', url: '/api/billing/webhook?data.id=123', payload, headers })).statusCode, 503);
    assert.equal(calls, 1);
  } finally {
    await app.close();
    for (const [key, value] of [['BILLING_ENABLED', previous.enabled], ['MP_WEBHOOK_SECRET', previous.secret]]) {
      if (value === undefined) delete process.env[key!]; else process.env[key!] = value;
    }
  }
});

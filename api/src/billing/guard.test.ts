import { test } from 'node:test';
import assert from 'node:assert/strict';
import { billingGuard } from './guard';
import { historyStart } from './policy';

test('limites cobrem rotas diretas e dados de outra família não influenciam a autorização', async () => {
  const before = process.env.BILLING_ENABLED; process.env.BILLING_ENABLED = 'true';
  let paid = false; let queried = '';
  const dependencies = {
    account: async (id: string) => { queried = id; return { paidUntil: paid ? new Date(Date.now() + 86400000) : null } as any; },
    tenant: async () => ({ ownerId: 'owner' }),
  };
  async function request(route: string, userId = 'owner', query: object = {}, body: object = {}) {
    let status = 200; let result: any;
    const reply: any = { status(code: number) { status = code; return this; }, send(value: any) { result = value; return this; } };
    await billingGuard({ user: { id: userId, tenantId: 'family-a', role: 'ADMIN' }, routeOptions: { url: route }, query, body, method: 'POST', log: { error() {} } } as any, reply, dependencies);
    return { status, result };
  }
  try {
    for (const route of ['/api/users/invite', '/api/patients/:id/report-data', '/api/documents', '/api/patients/:patientId/documents']) {
      assert.equal((await request(route, 'owner', { tenantId: 'paid-family' })).status, 403);
      assert.equal(queried, 'family-a');
    }
    assert.equal((await request('/api/patients/:patientId/medications/history', 'owner', { date: '2000-01-01' })).status, 403);
    assert.equal((await request('/api/patients/:patientId/medications/history', 'owner', { date: historyStart() })).status, 200);
    assert.equal((await request('/api/medications/history/toggle', 'owner', {}, { date: '2000-01-01' })).status, 403);
    assert.equal((await request('/api/appointments')).status, 200);
    assert.equal((await request('/api/patients', 'caregiver')).result.code, 'BILLING_ACCESS_SUSPENDED');
    assert.equal((await request('/api/billing/status', 'caregiver')).status, 200);
    paid = true;
    assert.equal((await request('/api/documents', 'caregiver')).status, 200);
    process.env.BILLING_ENABLED = 'false'; queried = '';
    assert.equal((await request('/api/documents')).status, 200); assert.equal(queried, '');
  } finally {
    if (before === undefined) delete process.env.BILLING_ENABLED; else process.env.BILLING_ENABLED = before;
  }
});

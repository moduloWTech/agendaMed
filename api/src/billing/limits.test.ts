import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PatientRepository } from '../repositories/patient.repository';
import { reserveUpload } from './storage';
import { STORAGE_BYTES } from './policy';

test('cadastro de paciente bloqueia a família antes de contar e respeita o tenant', async () => {
  const prev = process.env.BILLING_ENABLED; process.env.BILLING_ENABLED = 'true';
  const steps: string[] = [];
  let count = 0; let validUser = true;
  const tx: any = {
    $queryRaw: async () => { steps.push('lock'); },
    billingAccount: { findUnique: async () => ({}) },
    user: { findFirst: async ({ where }: any) => { assert.equal(where.tenantId, 'a'); return validUser ? {} : null; } },
    patient: { count: async ({ where }: any) => { steps.push('count'); assert.equal(where.tenantId, 'a'); return count; }, create: async ({ data }: any) => { count++; steps.push('create'); return data; } },
  };
  const db: any = { $transaction: async (action: any) => action(tx) };
  try {
    const repo = new PatientRepository(db);
    const data = { tenantId: 'a', userId: 'owner', name: 'Maria' };
    await repo.create(data); assert.deepEqual(steps, ['lock', 'count', 'create']);
    await assert.rejects(repo.create(data), /um paciente/);
    count = 0; validUser = false;
    await assert.rejects(repo.create(data), /não pertence/);
  } finally { if (prev === undefined) delete process.env.BILLING_ENABLED; else process.env.BILLING_ENABLED = prev; }
});

test('upload reserva quota atomicamente e não bloqueia fotos gratuitas', async () => {
  const prev = process.env.BILLING_ENABLED; process.env.BILLING_ENABLED = 'true';
  let used = 0;
  const dependencies = {
    account: async () => ({ paidUntil: null }) as any,
    db: { billingAccount: {
      updateMany: async ({ where, data }: any) => {
        assert.equal(where.tenantId, 'a');
        if (used > where.uploadedBytes.lte) return { count: 0 };
        used += data.uploadedBytes.increment; return { count: 1 };
      },
      update: async ({ data }: any) => { used -= data.uploadedBytes.decrement; return {}; },
    } } as any,
  };
  try {
    await assert.rejects(reserveUpload('a', 100, 'document', 'image/png', dependencies), /Família/);
    const undo = await reserveUpload('a', 100, 'photo', 'image/png', dependencies); assert.equal(used, 100);
    await undo(); assert.equal(used, 0);
    used = STORAGE_BYTES;
    await assert.rejects(reserveUpload('a', 1, 'photo', 'image/png', dependencies), /100 MB/);
  } finally {
    if (prev === undefined) delete process.env.BILLING_ENABLED; else process.env.BILLING_ENABLED = prev;
  }
});

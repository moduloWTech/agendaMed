import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planFor, assertFeature, historyStart, paidThrough, verifySignature } from './policy';
import { createHmac } from 'node:crypto';
const now = new Date('2026-12-01T02:00:00Z');
test('desativado e famílias anteriores preservam acesso', () => {
  assert.equal(planFor(null, true, now), 'LEGACY');
  assert.equal(planFor({ paidUntil: null }, false, now), 'LEGACY');
});
test('gratuito não libera recursos pagos; plano pago expira mesmo sem webhook', () => {
  assert.equal(planFor({ paidUntil: null }, true, now), 'FREE');
  assert.throws(() => assertFeature('FREE', 'reports'), /Família/);
  assert.doesNotThrow(() => assertFeature('FAMILY', 'reports'));
  assert.equal(planFor({ paidUntil: new Date('2026-12-02') }, true, now), 'FAMILY');
  assert.equal(planFor({ paidUntil: now }, true, now), 'FREE');
});
test('histórico usa sete dias de calendário em Fortaleza', () => {
  assert.equal(historyStart(now), '2026-11-24');
});
test('somente pagamentos aprovados integrais concedem período; fevereiro não transborda', () => {
  const payment = { status: 'approved', currency_id: 'BRL', transaction_amount: 19.9, transaction_amount_refunded: 0 };
  assert.equal(paidThrough('2026-01-31T12:00:00Z', payment)?.toISOString(), '2026-02-28T12:00:00.000Z');
  for (const status of ['pending', 'rejected', 'refunded', 'charged_back']) assert.equal(paidThrough('2026-01-31', { ...payment, status }), null);
  assert.equal(paidThrough('2026-01-31', { ...payment, transaction_amount: 1 }), null);
  assert.equal(paidThrough('2026-01-31', { ...payment, transaction_amount_refunded: 1 }), null);
});
test('webhook valida assinatura, identificador e validade temporal', () => {
  const ts = String(now.getTime());
  const signature = createHmac('sha256', 'secret').update(`id:abc;request-id:req;ts:${ts};`).digest('hex');
  assert.equal(verifySignature('ABC', 'req', `ts=${ts},v1=${signature}`, 'secret', now.getTime()), true);
  assert.equal(verifySignature('other', 'req', `ts=${ts},v1=${signature}`, 'secret', now.getTime()), false);
  assert.equal(verifySignature('ABC', 'req', `ts=${ts},v1=${signature}`, 'secret', now.getTime() + 601000), false);
  assert.equal(verifySignature('ABC', 'req', 'bad', 'secret'), false);
});

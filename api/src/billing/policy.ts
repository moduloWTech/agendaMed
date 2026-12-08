import { createHmac, timingSafeEqual } from 'node:crypto';
export const PRICE = 19.90;
export const STORAGE_BYTES = 100 * 1024 * 1024;
export type Plan = 'LEGACY' | 'FREE' | 'FAMILY';
export type Feature = 'team' | 'reports' | 'vault' | 'history';
export class BillingError extends Error {
  constructor(message: string, public statusCode = 403, public code = 'PLAN_REQUIRED') { super(message); }
}
export function enabled() { return process.env.BILLING_ENABLED === 'true'; }
export function familyTrialEnd(start: Date) {
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 15);
  return end;
}

export function planFor(account: { paidUntil: Date | null; trialUntil?: Date | null } | null, active = enabled(), now = new Date()): Plan {
  if (!active || !account) return 'LEGACY';
  if (account.paidUntil && account.paidUntil > now) return 'FAMILY';
  if (account.trialUntil && account.trialUntil > now) return 'FAMILY';
  return 'FREE';
}
export function assertFeature(plan: Plan, feature: Feature) {
  if (plan !== 'FREE') return;
  const labels = { team: 'Compartilhar os cuidados', reports: 'Gerar relatórios PDF', vault: 'Usar o cofre de documentos', history: 'Consultar o histórico anterior a 7 dias' };
  throw new BillingError(`${labels[feature]} faz parte do plano Família.`);
}
export function historyStart(now = new Date()) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const start = new Date(`${day}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - 6);
  return start.toISOString().slice(0, 10);
}
export interface Payment { status: string; currency_id: string; transaction_amount: number; transaction_amount_refunded?: number; live_mode?: boolean }
export function paidThrough(debitDate: string, payment: Payment): Date | null {
  if (payment.status !== 'approved' || payment.currency_id !== 'BRL' || Math.round(payment.transaction_amount * 100) !== 1990 || (payment.transaction_amount_refunded ?? 0) > 0) return null;
  const date = new Date(debitDate);
  if (!Number.isFinite(date.getTime())) return null;
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 1);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date;
}
export function verifySignature(id: string, requestId: string, signature: string, secret: string, now = Date.now()) {
  const parts = signature.split(',').map(part => part.trim().split('='));
  const ts = parts.find(([key]) => key === 'ts')?.[1];
  const hashes = parts.filter(([key]) => key === 'v1').map(([, value]) => value);
  if (!secret || !id || !requestId || !ts || !/^\d+$/.test(ts)) return false;
  const timestamp = Number(ts) < 1e12 ? Number(ts) * 1000 : Number(ts);
  if (Math.abs(now - timestamp) > 600000) return false;
  const expected = createHmac('sha256', secret).update(`id:${id.toLowerCase()};request-id:${requestId};ts:${ts};`).digest();
  return hashes.some(hash => /^[a-f0-9]{64}$/i.test(hash ?? '') && timingSafeEqual(expected, Buffer.from(hash, 'hex')));
}

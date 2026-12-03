"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BillingError = exports.STORAGE_BYTES = exports.PRICE = void 0;
exports.enabled = enabled;
exports.planFor = planFor;
exports.assertFeature = assertFeature;
exports.historyStart = historyStart;
exports.paidThrough = paidThrough;
exports.verifySignature = verifySignature;
const node_crypto_1 = require("node:crypto");
exports.PRICE = 19.90;
exports.STORAGE_BYTES = 100 * 1024 * 1024;
class BillingError extends Error {
    statusCode;
    code;
    constructor(message, statusCode = 403, code = 'PLAN_REQUIRED') {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
    }
}
exports.BillingError = BillingError;
function enabled() { return process.env.BILLING_ENABLED === 'true'; }
function planFor(account, active = enabled(), now = new Date()) {
    if (!active || !account)
        return 'LEGACY';
    return account.paidUntil && account.paidUntil > now ? 'FAMILY' : 'FREE';
}
function assertFeature(plan, feature) {
    if (plan !== 'FREE')
        return;
    const labels = { team: 'Compartilhar os cuidados', reports: 'Gerar relatórios PDF', vault: 'Usar o cofre de documentos', history: 'Consultar o histórico anterior a 7 dias' };
    throw new BillingError(`${labels[feature]} faz parte do plano Família.`);
}
function historyStart(now = new Date()) {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    const start = new Date(`${day}T12:00:00Z`);
    start.setUTCDate(start.getUTCDate() - 6);
    return start.toISOString().slice(0, 10);
}
function paidThrough(debitDate, payment) {
    if (payment.status !== 'approved' || payment.currency_id !== 'BRL' || Math.round(payment.transaction_amount * 100) !== 1990 || (payment.transaction_amount_refunded ?? 0) > 0)
        return null;
    const date = new Date(debitDate);
    if (!Number.isFinite(date.getTime()))
        return null;
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + 1);
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    date.setUTCDate(Math.min(day, lastDay));
    return date;
}
function verifySignature(id, requestId, signature, secret, now = Date.now()) {
    const parts = signature.split(',').map(part => part.trim().split('='));
    const ts = parts.find(([key]) => key === 'ts')?.[1];
    const hashes = parts.filter(([key]) => key === 'v1').map(([, value]) => value);
    if (!secret || !id || !requestId || !ts || !/^\d+$/.test(ts))
        return false;
    const timestamp = Number(ts) < 1e12 ? Number(ts) * 1000 : Number(ts);
    if (Math.abs(now - timestamp) > 600000)
        return false;
    const expected = (0, node_crypto_1.createHmac)('sha256', secret).update(`id:${id.toLowerCase()};request-id:${requestId};ts:${ts};`).digest();
    return hashes.some(hash => /^[a-f0-9]{64}$/i.test(hash ?? '') && (0, node_crypto_1.timingSafeEqual)(expected, Buffer.from(hash, 'hex')));
}

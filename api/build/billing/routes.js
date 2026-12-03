"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerBillingRoutes = registerBillingRoutes;
const zod_1 = require("zod");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const prisma_config_1 = require("../DB/prisma.config");
const service_1 = require("./service");
const policy_1 = require("./policy");
function registerBillingRoutes(app, service = service_1.billingService, authenticate = auth_middleware_1.authMiddleware) {
    app.register(async (scoped) => {
        scoped.addHook('preHandler', authenticate);
        scoped.setErrorHandler((error, request, reply) => {
            if (error instanceof policy_1.BillingError)
                return reply.status(error.statusCode).send({ error: error.message, code: error.code });
            if (error instanceof zod_1.z.ZodError)
                return reply.status(400).send({ error: error.issues[0].message });
            request.log.error({ message: 'Falha na operação de assinatura' });
            return reply.status(503).send({ error: 'Não foi possível atualizar sua assinatura. Tente novamente.' });
        });
        scoped.get('/api/billing/status', async (request) => service.status(request.user.tenantId));
        for (const action of ['checkout', 'sync', 'cancel']) {
            scoped.post(`/api/billing/${action}`, async (request) => {
                if (request.user.role !== 'ADMIN')
                    throw new policy_1.BillingError('Apenas administradores podem gerenciar a assinatura.', 403, 'FORBIDDEN');
                const tenantId = request.user.tenantId;
                if (action === 'checkout') {
                    const user = await prisma_config_1.prisma.user.findUniqueOrThrow({ where: { id: request.user.id } });
                    const email = zod_1.z.email('Cadastre um e-mail válido no seu perfil antes de assinar.').parse(user.email);
                    return service.checkout(tenantId, email);
                }
                if (action === 'sync')
                    await service.sync(tenantId);
                else
                    await service.cancel(tenantId);
                return service.status(tenantId);
            });
        }
    });
    app.post('/api/billing/webhook', { bodyLimit: 65536 }, async (request, reply) => {
        if (!(0, policy_1.enabled)())
            return reply.status(503).send({ error: 'Assinaturas desativadas.' });
        const query = request.query;
        const body = request.body;
        const id = query['data.id'];
        const signature = request.headers['x-signature'];
        const requestId = request.headers['x-request-id'];
        if (typeof id !== 'string' || !/^[a-z0-9-]+$/i.test(id) || typeof signature !== 'string' || typeof requestId !== 'string' || !(0, policy_1.verifySignature)(id, requestId, signature, process.env.MP_WEBHOOK_SECRET ?? '') || (body?.data?.id !== undefined && String(body.data.id).toLowerCase() !== id.toLowerCase())) {
            return reply.status(401).send({ error: 'Notificação de pagamento inválida.' });
        }
        const topic = body?.type ?? query.type;
        if (!['payment', 'subscription_preapproval', 'subscription_authorized_payment'].includes(topic ?? ''))
            return reply.send({ received: true });
        try {
            await service.webhook(topic, id);
            return reply.send({ received: true });
        }
        catch {
            // Não confirmar notificações cuja persistência falhou: o provedor deve tentar novamente.
            return reply.status(503).send({ error: 'Não foi possível processar a notificação. Tente novamente.' });
        }
    });
}
